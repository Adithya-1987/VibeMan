import { getPlayHistory } from '../../../services/spotifySync.js'

// GET /api/spotify/recent - Get user's recently played tracks from database
export async function get(req, res) {
  try {
    const { limit = 50, offset = 0 } = req.query
    
    console.log(`🎵 [API] Get play history request - limit: ${limit}, offset: ${offset}`)
    
    const result = await getPlayHistory(req.supabase, parseInt(limit), parseInt(offset))
    
    res.json({
      success: true,
      message: `Retrieved ${result.data.length} recently played tracks`,
      data: result.data
    })
  } catch (error) {
    console.error('❌ [API] Error getting play history:', error)
    
    res.status(500).json({
      success: false,
      error: 'fetch_failed',
      message: error.message
    })
  }
}
