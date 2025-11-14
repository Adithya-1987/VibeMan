import React, { useState, useEffect } from 'react'
import { useSpotifyAPI } from '../hooks/useSpotifyAPI'
import { useAuth } from '../context/AuthContext'
import TrackList from '../components/TrackList'

const LikedSongs = () => {
  const { signInWithSpotify, spotifyConnected, getSpotifyTokens } = useAuth()
  const { loading, connected, liked } = useSpotifyAPI()
  const [syncLoading, setSyncLoading] = useState(false)
  const [syncError, setSyncError] = useState(null)
  const [syncSuccess, setSyncSuccess] = useState(null)
  const [tracks, setTracks] = useState([])

  // Load tracks from database on mount
  useEffect(() => {
    if (spotifyConnected) {
      loadLikedSongs()
    }
  }, [spotifyConnected])

  const loadLikedSongs = async () => {
    try {
      console.log('🎵 [LikedSongs] Loading liked songs from database...')
      
      // Try to get tracks from our API first
      const response = await fetch('/api/spotify/liked?limit=50')
      
      if (response.ok) {
        const result = await response.json()
        if (result.success) {
          console.log(`✅ [LikedSongs] Loaded ${result.data.length} tracks from database`)
          setTracks(result.data)
          return
        }
      }
      
      // Fallback to existing Spotify API
      console.log('🔄 [LikedSongs] Fallback to Spotify API')
      setTracks(liked || [])
    } catch (error) {
      console.error('❌ [LikedSongs] Error loading tracks:', error)
      setSyncError('Failed to load tracks')
      setTracks(liked || [])
    }
  }

  const syncLikedSongs = async () => {
    if (!spotifyConnected) {
      setSyncError('Please connect your Spotify account first')
      return
    }

    setSyncLoading(true)
    setSyncError(null)
    setSyncSuccess(null)

    try {
      console.log('🎵 [LikedSongs] Starting sync...')
      
      const response = await fetch('/api/spotify/sync/liked', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          limit: 50,
          offset: 0
        })
      })

      const result = await response.json()

      if (result.success) {
        console.log(`✅ [LikedSongs] Sync completed: ${result.tracksSynced} tracks`)
        setSyncSuccess(`Successfully synced ${result.tracksSynced} tracks`)
        
        // Reload tracks from database
        await loadLikedSongs()
      } else {
        throw new Error(result.message || 'Sync failed')
      }
    } catch (error) {
      console.error('❌ [LikedSongs] Sync error:', error)
      setSyncError(error.message)
    } finally {
      setSyncLoading(false)
    }
  }

  if (loading) {
    return (
      <div>
        <button className="menu-btn" onClick={() => window.dispatchEvent(new Event('toggle-sidebar'))}>☰ Menu</button>
        <h2 style={{ marginBottom: 20 }}>Loading liked songs…</h2>
      </div>
    )
  }

  if (!connected) {
    return (
      <div>
        <button className="menu-btn" onClick={() => window.dispatchEvent(new Event('toggle-sidebar'))}>☰ Menu</button>
        <div className="login-card" style={{ maxWidth: 520 }}>
          <h2 style={{ marginBottom: 10 }}>Connect Spotify to view your Liked Songs</h2>
          <p style={{ color: '#888', marginBottom: 20 }}>
            Connect your Spotify account to sync and play your liked songs with 30-second previews.
          </p>
          <button className="btn btn-spotify" onClick={signInWithSpotify}>
            <span className="btn-icon">▶</span>
            Connect Spotify
          </button>
        </div>
      </div>
    )
  }

  return (
    <div>
      <button className="menu-btn" onClick={() => window.dispatchEvent(new Event('toggle-sidebar'))}>☰ Menu</button>
      
      <div style={{ marginBottom: 20 }}>
        <h2 style={{ marginBottom: 10 }}>Liked Songs</h2>
        
        {/* Sync controls */}
        <div style={{ 
          display: 'flex', 
          gap: '12px', 
          alignItems: 'center',
          marginBottom: '16px'
        }}>
          <button
            onClick={syncLikedSongs}
            disabled={syncLoading}
            className="btn"
            style={{
              background: syncLoading ? '#666' : '#1DB954',
              color: '#fff',
              border: 'none',
              padding: '8px 16px',
              borderRadius: '20px',
              cursor: syncLoading ? 'not-allowed' : 'pointer',
              fontSize: '14px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            {syncLoading ? (
              <>
                <div style={{
                  width: '14px',
                  height: '14px',
                  border: '2px solid #fff',
                  borderTopColor: 'transparent',
                  borderRadius: '50%',
                  animation: 'spin 0.8s linear infinite'
                }}></div>
                Syncing...
              </>
            ) : (
              <>
                🔄 Sync from Spotify
              </>
            )}
          </button>

          <span style={{ 
            color: '#888', 
            fontSize: '12px' 
          }}>
            {tracks.length} tracks loaded
          </span>
        </div>

        {/* Status messages */}
        {syncSuccess && (
          <div style={{
            padding: '12px',
            background: 'rgba(29,185,84,0.1)',
            border: '1px solid rgba(29,185,84,0.3)',
            borderRadius: '8px',
            color: '#1DB954',
            fontSize: '14px',
            marginBottom: '16px'
          }}>
            ✅ {syncSuccess}
          </div>
        )}

        {syncError && (
          <div style={{
            padding: '12px',
            background: 'rgba(255,59,48,0.1)',
            border: '1px solid rgba(255,59,48,0.3)',
            borderRadius: '8px',
            color: '#ff3b30',
            fontSize: '14px',
            marginBottom: '16px'
          }}>
            ❌ {syncError}
          </div>
        )}

        {/* Info message */}
        <div style={{
          padding: '12px',
          background: 'rgba(255,255,255,0.05)',
          borderRadius: '8px',
          fontSize: '12px',
          color: '#888',
          marginBottom: '16px'
        }}>
          💡 <strong>Tip:</strong> Click "Sync from Spotify" to import your latest liked songs. 
          Tracks with preview available will show a ♫ indicator - click them to play 30-second previews.
        </div>
      </div>

      {/* Track list with preview functionality */}
      <TrackList 
        tracks={tracks} 
        variant="liked"
        title="Your Liked Songs"
        showPreview={true}
        loading={syncLoading}
        error={syncError}
        emptyMessage="No liked songs found. Click 'Sync from Spotify' to import your liked songs."
      />

      <style jsx>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  )
}

export default LikedSongs
