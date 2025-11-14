import { getUserPlaylists, getPlaylist, getPlaylistTracks } from '$lib/spotifyApi';
import { successResponse, errorResponse, serverErrorResponse } from '../_utils/response';

export const GET = async ({ url, locals }) => {
  try {
    const { data: { session } } = await locals.supabase.auth.getSession();
    
    if (!session) {
      return errorResponse('Unauthorized', 401);
    }

    const playlistId = url.searchParams.get('id');
    const limit = parseInt(url.searchParams.get('limit') || '50');
    const offset = parseInt(url.searchParams.get('offset') || '0');

    if (playlistId) {
      // Get a specific playlist
      const playlist = await getPlaylist(session.user.id, playlistId);
      return successResponse(playlist);
    } else {
      // Get user's playlists
      const playlists = await getUserPlaylists(session.user.id, limit, offset);
      return successResponse(playlists);
    }
  } catch (error) {
    return serverErrorResponse(error);
  }
};
