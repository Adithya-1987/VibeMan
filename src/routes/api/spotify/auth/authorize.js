import { supabase } from '$lib/supabaseClient';
import { errorResponse } from '../../_utils/response';

export const GET = async ({ url, locals }) => {
  try {
    const { data: { session } } = await locals.supabase.auth.getSession();
    
    if (!session) {
      return errorResponse('Unauthorized', 401);
    }

    const scopes = [
      'user-read-email',
      'user-read-private',
      'user-read-recently-played',
      'user-library-read',
      'playlist-read-private',
      'user-read-playback-state',
      'user-modify-playback-state',
      'user-read-currently-playing',
      'user-read-playback-position',
      'user-top-read',
      'streaming'
    ];

    const params = new URLSearchParams({
      client_id: import.meta.env.VITE_SPOTIFY_CLIENT_ID,
      response_type: 'code',
      redirect_uri: `${url.origin}/api/spotify/auth/callback`,
      scope: scopes.join(' '),
      state: session.user.id,
      show_dialog: 'true'
    });

    return new Response(null, {
      status: 302,
      headers: {
        Location: `https://accounts.spotify.com/authorize?${params.toString()}`
      }
    });
  } catch (error) {
    console.error('Error in Spotify authorize:', error);
    return errorResponse('Failed to initiate Spotify authorization', 500);
  }
};
