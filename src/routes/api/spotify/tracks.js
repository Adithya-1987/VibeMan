import { 
  getTrack, 
  getSavedTracks, 
  saveTracks, 
  removeSavedTracks, 
  checkSavedTracks 
} from '$lib/spotifyApi';
import { successResponse, errorResponse, serverErrorResponse } from '../_utils/response';

export const GET = async ({ url, locals }) => {
  try {
    const { data: { session } } = await locals.supabase.auth.getSession();
    
    if (!session) {
      return errorResponse('Unauthorized', 401);
    }

    const trackId = url.searchParams.get('id');
    const limit = parseInt(url.searchParams.get('limit') || '50');
    const offset = parseInt(url.searchParams.get('offset') || '0');
    const ids = url.searchParams.get('ids');

    if (trackId) {
      // Get a specific track
      const track = await getTrack(session.user.id, trackId);
      return successResponse(track);
    } else if (ids) {
      // Check if tracks are saved
      const savedStatus = await checkSavedTracks(session.user.id, ids.split(','));
      return successResponse(savedStatus);
    } else {
      // Get user's saved tracks
      const savedTracks = await getSavedTracks(session.user.id, limit, offset);
      return successResponse(savedTracks);
    }
  } catch (error) {
    return serverErrorResponse(error);
  }
};

export const POST = async ({ request, locals }) => {
  try {
    const { data: { session } } = await locals.supabase.auth.getSession();
    
    if (!session) {
      return errorResponse('Unauthorized', 401);
    }

    const { trackIds } = await request.json();
    
    if (!trackIds || !Array.isArray(trackIds) || trackIds.length === 0) {
      return errorResponse('Invalid track IDs', 400);
    }

    await saveTracks(session.user.id, trackIds);
    return successResponse({ success: true });
  } catch (error) {
    return serverErrorResponse(error);
  }
};

export const DELETE = async ({ request, locals }) => {
  try {
    const { data: { session } } = await locals.supabase.auth.getSession();
    
    if (!session) {
      return errorResponse('Unauthorized', 401);
    }

    const { trackIds } = await request.json();
    
    if (!trackIds || !Array.isArray(trackIds) || trackIds.length === 0) {
      return errorResponse('Invalid track IDs', 400);
    }

    await removeSavedTracks(session.user.id, trackIds);
    return successResponse({ success: true });
  } catch (error) {
    return serverErrorResponse(error);
  }
};
