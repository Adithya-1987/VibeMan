import { 
  getDevices, 
  startPlayback, 
  pausePlayback, 
  skipToNext, 
  skipToPrevious,
  setShuffle,
  setRepeat,
  transferPlayback as transferPlaybackUtil
} from '$lib/spotifyApi';
import { successResponse, errorResponse, serverErrorResponse } from '../_utils/response';

// Get available devices
export const GET = async ({ locals }) => {
  try {
    const { data: { session } } = await locals.supabase.auth.getSession();
    
    if (!session) {
      return errorResponse('Unauthorized', 401);
    }

    const devices = await getDevices(session.user.id);
    return successResponse(devices);
  } catch (error) {
    return serverErrorResponse(error);
  }
};

// Control playback
export const POST = async ({ request, locals }) => {
  try {
    const { data: { session } } = await locals.supabase.auth.getSession();
    
    if (!session) {
      return errorResponse('Unauthorized', 401);
    }

    const { 
      action, 
      deviceId, 
      uris, 
      contextUri, 
      offset, 
      positionMs,
      state
    } = await request.json();

    switch (action) {
      case 'play':
        await startPlayback(session.user.id, deviceId, {
          ...(uris && { uris }),
          ...(contextUri && { context_uri: contextUri }),
          ...(offset !== undefined && { offset: { position: offset } }),
          ...(positionMs !== undefined && { position_ms: positionMs })
        });
        break;

      case 'pause':
        await pausePlayback(session.user.id, deviceId);
        break;

      case 'next':
        await skipToNext(session.user.id, deviceId);
        break;

      case 'previous':
        await skipToPrevious(session.user.id, deviceId);
        break;

      case 'shuffle':
        await setShuffle(session.user.id, state, deviceId);
        break;

      case 'repeat':
        await setRepeat(session.user.id, state, deviceId);
        break;

      case 'transfer':
        await transferPlaybackUtil(session.user.id, deviceId, true);
        break;

      default:
        return errorResponse('Invalid action', 400);
    }

    return successResponse({ success: true });
  } catch (error) {
    console.error('Player control error:', error);
    return serverErrorResponse(error);
  }
};
