import { syncLikedSongs, syncRecentlyPlayed, syncPlaylists, getLikedSongs, getPlayHistory, getPlaylists } from '../../services/spotifySync.js'

// GET /api/spotify/sync/liked - Sync liked songs from Spotify
export async function get(req, res) {
  try {
    const { limit = 50, offset = 0 } = req.query
    
    console.log(`🎵 [API] Sync liked songs request - limit: ${limit}, offset: ${offset}`)
    
    const result = await syncLikedSongs(req.supabase, parseInt(limit), parseInt(offset))
    
    res.json({
      success: true,
      message: `Successfully synced ${result.tracksSynced} liked songs`,
      ...result
    })
  } catch (error) {
    console.error('❌ [API] Error syncing liked songs:', error)
    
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

// POST /api/spotify/sync/liked - Force sync liked songs
export async function post(req, res) {
  try {
    const { limit = 50, offset = 0 } = req.body
    
    console.log(`🎵 [API] Force sync liked songs request - limit: ${limit}, offset: ${offset}`)
    
    const result = await syncLikedSongs(req.supabase, parseInt(limit), parseInt(offset))
    
    res.json({
      success: true,
      message: `Force synced ${result.tracksSynced} liked songs`,
      ...result
    })
  } catch (error) {
    console.error('❌ [API] Error force syncing liked songs:', error)
    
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
