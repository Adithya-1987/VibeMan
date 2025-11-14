import { supabase } from '$lib/supabaseClient';
import { errorResponse } from '../../../_utils/response';

export const GET = async ({ url, locals }) => {
  try {
    const code = url.searchParams.get('code');
    const state = url.searchParams.get('state');
    const error = url.searchParams.get('error');

    if (error) {
      console.error('Spotify auth error:', error);
      return new Response(null, {
        status: 302,
        headers: {
          Location: '/?error=spotify_auth_failed'
        }
      });
    }

    if (!code || !state) {
      return new Response(null, {
        status: 302,
        headers: {
          Location: '/?error=invalid_auth_response'
        }
      });
    }

    // Exchange the authorization code for an access token
    const tokenResponse = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${btoa(`${import.meta.env.VITE_SPOTIFY_CLIENT_ID}:${import.meta.env.VITE_SPOTIFY_CLIENT_SECRET}`)}`
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: `${url.origin}/api/spotify/auth/callback`,
        client_id: import.meta.env.VITE_SPOTIFY_CLIENT_ID
      })
    });

    if (!tokenResponse.ok) {
      const error = await tokenResponse.text();
      console.error('Failed to get access token:', error);
      return new Response(null, {
        status: 302,
        headers: {
          Location: '/?error=token_exchange_failed'
        }
      });
    }

    const tokenData = await tokenResponse.json();
    const expiresAt = new Date();
    expiresAt.setSeconds(expiresAt.getSeconds() + tokenData.expires_in);

    // Get user profile from Spotify
    const profileResponse = await fetch('https://api.spotify.com/v1/me', {
      headers: {
        'Authorization': `Bearer ${tokenData.access_token}`
      }
    });

    if (!profileResponse.ok) {
      console.error('Failed to get user profile from Spotify');
      return new Response(null, {
        status: 302,
        headers: {
          Location: '/?error=failed_to_get_profile'
        }
      });
    }

    const profile = await profileResponse.json();

    // Save tokens to database
    const { error: tokenError } = await supabase
      .from('spotify_tokens')
      .upsert({
        user_id: state,
        access_token: tokenData.access_token,
        refresh_token: tokenData.refresh_token,
        expires_at: expiresAt.toISOString(),
        scope: tokenData.scope,
        token_type: tokenData.token_type
      }, {
        onConflict: 'user_id'
      });

    if (tokenError) {
      console.error('Error saving tokens:', tokenError);
      return new Response(null, {
        status: 302,
        headers: {
          Location: '/?error=token_save_failed'
        }
      });
    }

    // Update user profile with Spotify connection status
    const { error: profileError } = await supabase
      .from('user_profiles')
      .update({
        spotify_connected: true,
        spotify_user_id: profile.id
      })
      .eq('id', state);

    if (profileError) {
      console.error('Error updating user profile:', profileError);
      // Don't fail the whole flow if profile update fails
    }

    // Redirect back to the app
    return new Response(null, {
      status: 302,
      headers: {
        Location: '/dashboard?spotify_connected=true'
      }
    });

  } catch (error) {
    console.error('Error in Spotify callback:', error);
    return new Response(null, {
      status: 302,
      headers: {
        Location: '/?error=spotify_auth_error'
      }
    });
  }
};
