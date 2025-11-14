import { getUserProfile } from '$lib/spotifyApi';
import { successResponse, errorResponse, serverErrorResponse } from '../_utils/response';

export const GET = async ({ locals }) => {
  try {
    const { data: { session } } = await locals.supabase.auth.getSession();
    
    if (!session) {
      return errorResponse('Unauthorized', 401);
    }

    const profile = await getUserProfile(session.user.id);
    return successResponse(profile);
  } catch (error) {
    return serverErrorResponse(error);
  }
};
