import { supabase } from '../../lib/supabaseClient.js'

// GET /api/debug/auth - Debug endpoint for authentication state
export async function get(req, res) {
  try {
    console.log('🔍 [Debug] Auth debug request')
    
    // Get current session
    const { data: { session }, error: sessionError } = await req.supabase.auth.getSession()
    
    if (sessionError) {
      return res.status(500).json({
        success: false,
        error: 'session_check_failed',
        message: sessionError.message
      })
    }

    if (!session) {
      return res.status(401).json({
        success: false,
        error: 'not_authenticated',
        message: 'No active session found',
        debug: {
          session: null,
          user: null,
          spotifyConnected: false,
          spotifyTokens: null,
          userProfile: null
        }
      })
    }

    // Get user profile
    const { data: profile, error: profileError } = await req.supabase
      .from('user_profiles')
      .select('*')
      .eq('id', session.user.id)
      .single()

    // Get Spotify tokens
    const { data: tokens, error: tokensError } = await req.supabase
      .from('spotify_tokens')
      .select('*')
      .eq('user_id', session.user.id)
      .single()

    // Check token expiry
    let tokenStatus = 'not_found'
    if (tokens) {
      const expiresAt = new Date(tokens.expires_at)
      const now = new Date()
      tokenStatus = expiresAt > now ? 'valid' : 'expired'
    }

    // Get database stats
    const { data: likedSongsCount } = await req.supabase
      .from('liked_songs')
      .select('id', { count: 'exact', head: true })
      .eq('supabase_user_id', session.user.id)

    const { data: playlistsCount } = await req.supabase
      .from('playlists')
      .select('id', { count: 'exact', head: true })
      .eq('supabase_user_id', session.user.id)

    const { data: historyCount } = await req.supabase
      .from('play_history')
      .select('id', { count: 'exact', head: true })
      .eq('supabase_user_id', session.user.id)

    const debugInfo = {
      session: {
        exists: !!session,
        expiresAt: session?.expires_at,
        provider: session?.user?.app_metadata?.provider
      },
      user: {
        id: session?.user?.id,
        email: session?.user?.email,
        created: session?.user?.created_at,
        lastSignIn: session?.user?.last_sign_in_at
      },
      userProfile: profile ? {
        id: profile.id,
        displayName: profile.display_name,
        spotifyUserId: profile.spotify_user_id,
        spotifyConnected: profile.spotify_connected,
        avatarUrl: profile.avatar_url,
        updated: profile.updated_at
      } : null,
      spotifyTokens: tokens ? {
        exists: true,
        userId: tokens.user_id,
        spotifyUserId: tokens.spotify_user_id,
        tokenType: tokens.token_type,
        expiresAt: tokens.expires_at,
        status: tokenStatus,
        scope: tokens.scope,
        created: tokens.created_at,
        // Never return actual tokens in debug
        hasAccessToken: !!tokens.access_token,
        hasRefreshToken: !!tokens.refresh_token
      } : {
        exists: false,
        status: 'not_found'
      },
      database: {
        likedSongsCount: likedSongsCount?.length || 0,
        playlistsCount: playlistsCount?.length || 0,
        historyCount: historyCount?.length || 0
      },
      environment: {
        nodeEnv: process.env.NODE_ENV,
        hasSpotifyClientId: !!process.env.SPOTIFY_CLIENT_ID,
        hasSpotifyClientSecret: !!process.env.SPOTIFY_CLIENT_SECRET,
        supabaseUrl: process.env.VITE_SUPABASE_URL || 'not set'
      },
      errors: {
        sessionError: sessionError?.message || null,
        profileError: profileError?.message || null,
        tokensError: tokensError?.message || null
      }
    }

    console.log('✅ [Debug] Auth debug completed for user:', session.user.email)

    res.json({
      success: true,
      message: 'Debug information retrieved successfully',
      debug: debugInfo
    })

  } catch (error) {
    console.error('❌ [Debug] Auth debug error:', error)
    res.status(500).json({
      success: false,
      error: 'debug_failed',
      message: error.message
    })
  }
}

// POST /api/debug/auth - Test authentication flow
export async function post(req, res) {
  try {
    console.log('🔍 [Debug] Auth test request')
    
    const { action } = req.body

    switch (action) {
      case 'test_spotify_tokens': {
        // Test if Spotify tokens are valid by making a test API call
        const { data: { session }, error: sessionError } = await req.supabase.auth.getSession()
        
        if (sessionError || !session) {
          return res.status(401).json({
            success: false,
            error: 'not_authenticated',
            message: 'No active session'
          })
        }

        const { data: tokens, error: tokensError } = await req.supabase
          .from('spotify_tokens')
          .select('*')
          .eq('user_id', session.user.id)
          .single()

        if (tokensError || !tokens) {
          return res.json({
            success: false,
            error: 'no_spotify_tokens',
            message: 'No Spotify tokens found for user'
          })
        }

        // Test Spotify API call
        try {
          const response = await fetch('https://api.spotify.com/v1/me', {
            headers: {
              'Authorization': `Bearer ${tokens.access_token}`
            }
          })

          if (response.ok) {
            const profile = await response.json()
            return res.json({
              success: true,
              message: 'Spotify tokens are valid',
              test: {
                apiCallSuccess: true,
                profile: {
                  id: profile.id,
                  displayName: profile.display_name,
                  email: profile.email,
                  country: profile.country,
                  product: profile.product
                }
              }
            })
          } else {
            return res.json({
              success: false,
              error: 'spotify_api_error',
              message: `Spotify API returned ${response.status}`,
              test: {
                apiCallSuccess: false,
                status: response.status
              }
            })
          }
        } catch (apiError) {
          return res.json({
            success: false,
            error: 'spotify_api_exception',
            message: apiError.message,
            test: {
              apiCallSuccess: false,
              exception: apiError.message
            }
          })
        }
      }

      case 'refresh_spotify_tokens': {
        // Test token refresh
        return res.json({
          success: false,
          error: 'not_implemented',
          message: 'Token refresh test not implemented in debug endpoint'
        })
      }

      default:
        return res.status(400).json({
          success: false,
          error: 'invalid_action',
          message: `Unknown debug action: ${action}`
        })
    }

  } catch (error) {
    console.error('❌ [Debug] Auth test error:', error)
    res.status(500).json({
      success: false,
      error: 'debug_test_failed',
      message: error.message
    })
  }
}
