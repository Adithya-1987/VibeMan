import { getLikedSongs } from '../../../services/spotifySync.js'

// GET /api/spotify/liked - Get user's liked songs from database
export async function get(req, res) {
  try {
    const { limit = 50, offset = 0 } = req.query
    
    console.log(`🎵 [API] Get liked songs request - limit: ${limit}, offset: ${offset}`)
    
    const result = await getLikedSongs(req.supabase, parseInt(limit), parseInt(offset))
    
    res.json({
      success: true,
      message: `Retrieved ${result.data.length} liked songs`,
      data: result.data
    })
  } catch (error) {
    console.error('❌ [API] Error getting liked songs:', error)
    
    res.status(500).json({
      success: false,
      error: 'fetch_failed',
      message: error.message
    })
  }
}
