import { syncRecentlyPlayed } from '../../../services/spotifySync.js'

// GET /api/spotify/sync/recent - Sync recently played tracks from Spotify
export async function get(req, res) {
  try {
    const { limit = 50 } = req.query
    
    console.log(`🎵 [API] Sync recently played request - limit: ${limit}`)
    
    const result = await syncRecentlyPlayed(req.supabase, parseInt(limit))
    
    res.json({
      success: true,
      message: `Successfully synced ${result.tracksSynced} recently played tracks`,
      ...result
    })
  } catch (error) {
    console.error('❌ [API] Error syncing recently played:', error)
    
    if (error.message === 'user_not_connected_spotify') {
      return res.status(401).json({
        success: false,
        error: 'user_not_connected_spotify',
        message: 'User has not connected their Spotify account'
      })
    }
    
    res.status(500).json({
      success: false,
      error: 'sync_failed',
      message: error.message
    })
  }
}

// POST /api/spotify/sync/recent - Force sync recently played tracks
export async function post(req, res) {
  try {
    const { limit = 50 } = req.body
    
    console.log(`🎵 [API] Force sync recently played request - limit: ${limit}`)
    
    const result = await syncRecentlyPlayed(req.supabase, parseInt(limit))
    
    res.json({
      success: true,
      message: `Force synced ${result.tracksSynced} recently played tracks`,
      ...result
    })
  } catch (error) {
    console.error('❌ [API] Error force syncing recently played:', error)
    
    if (error.message === 'user_not_connected_spotify') {
      return res.status(401).json({
        success: false,
        error: 'user_not_connected_spotify',
        message: 'User has not connected their Spotify account'
      })
    }
    
    res.status(500).json({
      success: false,
      error: 'sync_failed',
      message: error.message
    })
  }
}
