import React, { useState } from 'react'
import { useSpotifyAPI } from '../hooks/useSpotifyAPI'
import { useSpotifyPlayer } from '../context/SpotifyPlayerContext'
import AudioPreviewPlayer from './AudioPreviewPlayer'

const extractTrack = (item, variant) => {
  if (variant === 'recent' || variant === 'liked') return item?.track
  return item
}

const TrackList = ({ 
  tracks = [], 
  variant = 'top',
  title = 'Tracks',
  showPreview = true,
  loading = false,
  error = null,
  emptyMessage = 'No tracks found'
}) => {
  const { connected } = useSpotifyAPI()
  const sp = useSpotifyPlayer()
  const [currentlyPlaying, setCurrentlyPlaying] = useState(null)

  const handlePlayStateChange = (track) => {
    setCurrentlyPlaying(track)
  }

  const getTrackData = (track, item) => {
    // Extract track data based on variant
    const trackData = extractTrack(item, variant)
    
    // Create a unified track object for the audio player
    return {
      spotify_track_id: trackData?.id,
      track_name: trackData?.name,
      name: trackData?.name,
      artists: trackData?.artists || [],
      album: trackData?.album || {},
      preview_url: trackData?.preview_url,
      duration_ms: trackData?.duration_ms,
      external_url: trackData?.external_urls?.spotify,
      added_at: item?.added_at,
      // Keep original data for compatibility
      ...trackData
    }
  }

  if (loading) {
    return (
      <div className="track-list" style={{ padding: '20px' }}>
        <h3 style={{ color: '#fff', marginBottom: '16px' }}>{title}</h3>
        <div style={{ textAlign: 'center', padding: '40px' }}>
          <div style={{
            width: '32px',
            height: '32px',
            border: '3px solid #2a2a2a',
            borderTopColor: '#1DB954',
            borderRadius: '50%',
            animation: 'spin 0.8s linear infinite',
            margin: '0 auto 16px'
          }}></div>
          <div style={{ color: '#888' }}>Loading tracks...</div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="track-list" style={{ padding: '20px' }}>
        <h3 style={{ color: '#fff', marginBottom: '16px' }}>{title}</h3>
        <div style={{
          padding: '16px',
          background: 'rgba(255,59,48,0.1)',
          border: '1px solid rgba(255,59,48,0.3)',
          borderRadius: '8px',
          color: '#ff3b30'
        }}>
          Error loading tracks: {error}
        </div>
      </div>
    )
  }

  if (!tracks?.length) {
    return (
      <div className="track-list" style={{ padding: '20px' }}>
        <h3 style={{ color: '#fff', marginBottom: '16px' }}>{title}</h3>
        <div style={{ textAlign: 'center', padding: '40px', color: '#888' }}>
          {emptyMessage}
        </div>
      </div>
    )
  }

  return (
    <div className="track-list" style={{ padding: '20px' }}>
      <h3 style={{ color: '#fff', marginBottom: '16px' }}>
        {title} ({tracks.length})
      </h3>

      {/* Original songs container for compatibility */}
      <div className="songs-container">
        {tracks.map((item, idx) => {
          const trackData = extractTrack(item, variant)
          if (!trackData) return null
          
          const img = trackData?.album?.images?.[0]?.url || 'https://via.placeholder.com/300x300?text=Track'
          const unifiedTrack = getTrackData(trackData, item)
          const isCurrentlyPlaying = currentlyPlaying?.spotify_track_id === trackData?.id
          
          const onClick = async () => {
            if (connected && trackData?.uri && sp?.playUris) {
              console.log(`🎵 [TrackList] Playing via Spotify: ${trackData.name}`)
              await sp.playUris([trackData.uri])
            } else {
              console.log(`🎵 [TrackList] Spotify not connected, showing preview`)
            }
          }

          return (
            <div 
              key={trackData.id || idx} 
              className="song-card" 
              onClick={onClick}
              style={{
                background: isCurrentlyPlaying ? 'rgba(29,185,84,0.1)' : '',
                border: isCurrentlyPlaying ? '1px solid rgba(29,185,84,0.3)' : '',
                borderRadius: '8px',
                padding: '8px',
                marginBottom: '8px',
                cursor: 'pointer',
                transition: 'all 0.2s ease'
              }}
            >
              <div className="song-cover" style={{ position: 'relative' }}>
                <img 
                  src={img} 
                  alt={trackData?.name} 
                  style={{ 
                    width: '100%', 
                    height: '100%', 
                    objectFit: 'cover',
                    borderRadius: '4px'
                  }} 
                />
                
                {/* Preview indicator */}
                {showPreview && trackData?.preview_url && (
                  <div style={{
                    position: 'absolute',
                    top: '4px',
                    right: '4px',
                    background: 'rgba(29,185,84,0.9)',
                    color: '#fff',
                    fontSize: '10px',
                    padding: '2px 6px',
                    borderRadius: '12px',
                    fontWeight: 'bold'
                  }}>
                    ♫
                  </div>
                )}
                
                {/* Currently playing indicator */}
                {isCurrentlyPlaying && (
                  <div style={{
                    position: 'absolute',
                    top: '4px',
                    left: '4px',
                    background: 'rgba(29,185,84,0.9)',
                    color: '#fff',
                    fontSize: '10px',
                    padding: '2px 6px',
                    borderRadius: '12px',
                    fontWeight: 'bold'
                  }}>
                    ▶
                  </div>
                )}
              </div>
              
              <div className="song-info">
                <h4 title={trackData?.name} style={{ color: '#fff', margin: '0 0 4px 0' }}>
                  {trackData?.name}
                </h4>
                <p 
                  title={trackData?.artists?.map(a => a.name).join(', ')} 
                  style={{ color: '#888', margin: '0', fontSize: '12px' }}
                >
                  {trackData?.artists?.map(a => a.name).join(', ')}
                </p>
                
                {/* Additional track info */}
                <div style={{ 
                  fontSize: '11px', 
                  color: '#666', 
                  marginTop: '4px',
                  display: 'flex',
                  gap: '8px',
                  alignItems: 'center'
                }}>
                  {trackData?.duration_ms && (
                    <span>
                      {Math.floor(trackData.duration_ms / 60000)}:
                      {Math.floor((trackData.duration_ms % 60000) / 1000).toString().padStart(2, '0')}
                    </span>
                  )}
                  {showPreview && trackData?.preview_url && (
                    <span style={{ color: '#1DB954' }}>Preview available</span>
                  )}
                  {!showPreview || !trackData?.preview_url ? (
                    <span style={{ color: '#666' }}>No preview</span>
                  ) : null}
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Audio player for preview playback */}
      {showPreview && currentlyPlaying && (
        <div style={{ marginTop: '20px' }}>
          <AudioPreviewPlayer
            track={currentlyPlaying}
            onPlayStateChange={handlePlayStateChange}
          />
        </div>
      )}

      {/* Preview controls info */}
      {showPreview && (
        <div style={{
          marginTop: '16px',
          padding: '12px',
          background: 'rgba(255,255,255,0.05)',
          borderRadius: '8px',
          fontSize: '12px',
          color: '#888'
        }}>
          💡 Click on any track with a ♫ indicator to play a 30-second preview. 
          Full playback requires Spotify Premium connection.
        </div>
      )}

      <style jsx>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  )
}

export default TrackList
