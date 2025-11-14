import { syncPlaylists } from '../../../services/spotifySync.js'

// GET /api/spotify/sync/playlists - Sync user playlists from Spotify
export async function get(req, res) {
  try {
    console.log(`🎵 [API] Sync playlists request`)
    
    const result = await syncPlaylists(req.supabase)
    
    res.json({
      success: true,
      message: `Successfully synced ${result.playlistsSynced} playlists`,
      ...result
    })
  } catch (error) {
    console.error('❌ [API] Error syncing playlists:', error)
    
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

// POST /api/spotify/sync/playlists - Force sync user playlists
export async function post(req, res) {
  try {
    console.log(`🎵 [API] Force sync playlists request`)
    
    const result = await syncPlaylists(req.supabase)
    
    res.json({
      success: true,
      message: `Force synced ${result.playlistsSynced} playlists`,
      ...result
    })
  } catch (error) {
    console.error('❌ [API] Error force syncing playlists:', error)
    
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
