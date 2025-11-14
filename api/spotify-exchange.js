// Serverless Spotify OAuth Exchange Function
// This provides a safe fallback when Supabase's built-in OAuth fails

const express = require('express');
const cors = require('cors');
const fetch = require('node-fetch');

const app = express();
app.use(cors());
app.use(express.json());

// Required environment variables
const SPOTIFY_CLIENT_ID = process.env.SPOTIFY_CLIENT_ID || '76ee5a8f138541f8a9ae427184f5dccf';
const SPOTIFY_CLIENT_SECRET = process.env.SPOTIFY_CLIENT_SECRET;
const REDIRECT_URI = process.env.SPOTIFY_REDIRECT_URI || 'https://kgikuwpfwzlzvwrtxxyj.supabase.co/auth/v1/callback';
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://kgikuwpfwzlzvwrtxxyj.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SPOTIFY_CLIENT_SECRET) {
    console.error('SPOTIFY_CLIENT_SECRET environment variable is required');
    process.exit(1);
}

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Main OAuth exchange endpoint
app.post('/exchange', async (req, res) => {
    const { code, state } = req.body;
    
    if (!code) {
        return res.status(400).json({ 
            error: 'missing_code',
            message: 'Authorization code is required' 
        });
    }
    
    try {
        console.log(`🔄 Starting OAuth exchange for code: ${code.substring(0, 10)}...`);
        
        // Step 1: Exchange authorization code for access token
        console.log('🔑 Exchanging code for access token...');
        const tokenResponse = await fetch('https://accounts.spotify.com/api/token', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                'Authorization': `Basic ${Buffer.from(`${SPOTIFY_CLIENT_ID}:${SPOTIFY_CLIENT_SECRET}`).toString('base64')}`
            },
            body: new URLSearchParams({
                grant_type: 'authorization_code',
                code: code,
                redirect_uri: REDIRECT_URI
            })
        });
        
        const tokenData = await tokenResponse.json();
        
        if (!tokenResponse.ok) {
            console.error('❌ Token exchange failed:', tokenData);
            return res.status(tokenResponse.status).json({
                error: 'token_exchange_failed',
                message: 'Failed to exchange authorization code',
                details: tokenData
            });
        }
        
        console.log('✅ Token exchange successful');
        
        // Step 2: Fetch user profile from Spotify
        console.log('👤 Fetching user profile...');
        const profileResponse = await fetch('https://api.spotify.com/v1/me', {
            headers: {
                'Authorization': `Bearer ${tokenData.access_token}`
            }
        });
        
        const profileData = await profileResponse.json();
        
        if (!profileResponse.ok) {
            console.error('❌ Profile fetch failed:', profileData);
            return res.status(profileResponse.status).json({
                error: 'profile_fetch_failed',
                message: 'Failed to fetch user profile from Spotify',
                details: profileData
            });
        }
        
        console.log('✅ Profile fetch successful');
        console.log(`👤 User: ${profileData.display_name} (${profileData.email})`);
        
        // Step 3: Validate profile has required fields
        if (!profileData.email) {
            console.error('❌ Profile missing email field');
            return res.status(400).json({
                error: 'missing_email',
                message: 'Spotify profile is missing email address',
                profile: {
                    id: profileData.id,
                    display_name: profileData.display_name,
                    email: null
                }
            });
        }
        
        // Step 4: Create Supabase session (if service role key is available)
        let supabaseSession = null;
        if (SUPABASE_SERVICE_ROLE_KEY) {
            console.log('🔐 Creating Supabase session...');
            try {
                const supabaseResponse = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
                        'apikey': SUPABASE_SERVICE_ROLE_KEY
                    },
                    body: JSON.stringify({
                        email: profileData.email,
                        user_metadata: {
                            provider: 'spotify',
                            spotify_id: profileData.id,
                            display_name: profileData.display_name,
                            full_name: profileData.display_name,
                            avatar_url: profileData.images?.[0]?.url,
                            country: profileData.country,
                            product: profileData.product
                        },
                        app_metadata: {
                            provider: 'spotify',
                            providers: ['spotify']
                        }
                    })
                });
                
                if (supabaseResponse.ok) {
                    const supabaseUser = await supabaseResponse.json();
                    console.log('✅ Supabase user created/fetched');
                    
                    // Create session for the user
                    const sessionResponse = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
                            'apikey': SUPABASE_SERVICE_ROLE_KEY
                        },
                        body: JSON.stringify({
                            email: profileData.email,
                            password: 'spotify_oauth_user' // Special password for OAuth users
                        })
                    });
                    
                    if (sessionResponse.ok) {
                        supabaseSession = await sessionResponse.json();
                        console.log('✅ Supabase session created');
                    } else {
                        console.warn('⚠️ Could not create Supabase session, but user exists');
                    }
                } else {
                    console.warn('⚠️ Could not create Supabase user:', await supabaseResponse.text());
                }
            } catch (supabaseError) {
                console.warn('⚠️ Supabase integration failed:', supabaseError.message);
            }
        } else {
            console.log('⚠️ SUPABASE_SERVICE_ROLE_KEY not provided, skipping Supabase integration');
        }
        
        // Step 5: Return successful response
        const response = {
            success: true,
            profile: {
                id: profileData.id,
                display_name: profileData.display_name,
                email: profileData.email,
                avatar_url: profileData.images?.[0]?.url,
                country: profileData.country,
                product: profileData.product
            },
            tokens: {
                access_token: tokenData.access_token,
                refresh_token: tokenData.refresh_token,
                expires_in: tokenData.expires_in,
                scope: tokenData.scope
            },
            supabase_session: supabaseSession
        };
        
        console.log('🎉 OAuth exchange completed successfully');
        res.json(response);
        
    } catch (error) {
        console.error('❌ Unexpected error during OAuth exchange:', error);
        res.status(500).json({
            error: 'internal_error',
            message: 'Unexpected error during OAuth exchange',
            details: error.message
        });
    }
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('❌ Server error:', err);
    res.status(500).json({
        error: 'server_error',
        message: 'Internal server error'
    });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
    console.log(`🚀 Spotify OAuth Exchange Server running on port ${PORT}`);
    console.log(`📊 Health check: http://localhost:${PORT}/health`);
    console.log(`🔗 Exchange endpoint: http://localhost:${PORT}/exchange`);
});

module.exports = app;
