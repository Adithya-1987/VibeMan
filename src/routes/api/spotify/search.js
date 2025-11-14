import { search } from '$lib/spotifyApi';
import { successResponse, errorResponse, serverErrorResponse } from '../_utils/response';

export const GET = async ({ url, locals }) => {
  try {
    const { data: { session } } = await locals.supabase.auth.getSession();
    
    if (!session) {
      return errorResponse('Unauthorized', 401);
    }

    const query = url.searchParams.get('q');
    const type = url.searchParams.get('type') || 'track,album,artist,playlist';
    const limit = parseInt(url.searchParams.get('limit') || '20');
    const offset = parseInt(url.searchParams.get('offset') || '0');

    if (!query) {
      return errorResponse('Search query is required', 400);
    }

    const results = await search(
      session.user.id,
      query,
      type.split(','),
      limit,
      offset
    );

    return successResponse(results);
  } catch (error) {
    console.error('Search error:', error);
    return serverErrorResponse(error);
  }
};
