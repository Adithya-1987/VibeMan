import React, { useState, useRef, useEffect } from 'react'

const AudioPreviewPlayer = ({ track, onPlayStateChange }) => {
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [error, setError] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  
  const audioRef = useRef(null)
  const progressIntervalRef = useRef(null)

  const previewUrl = track?.preview_url
  const trackName = track?.track_name || track?.name
  const artists = track?.artists || []

  // Effect to handle audio events
  useEffect(() => {
    const audio = audioRef.current
    
    if (!audio) return

    const handleLoadedMetadata = () => {
      setDuration(audio.duration)
      setIsLoading(false)
      console.log(`🎵 [AudioPlayer] Loaded metadata for: ${trackName}`)
    }

    const handleTimeUpdate = () => {
      setCurrentTime(audio.currentTime)
    }

    const handleEnded = () => {
      setIsPlaying(false)
      setCurrentTime(0)
      if (onPlayStateChange) {
        onPlayStateChange(null) // Notify parent that playback ended
      }
      console.log(`🎵 [AudioPlayer] Ended: ${trackName}`)
    }

    const handleError = (e) => {
      setError('Failed to load preview')
      setIsLoading(false)
      setIsPlaying(false)
      console.error(`❌ [AudioPlayer] Error for ${trackName}:`, e)
    }

    const handleCanPlay = () => {
      setIsLoading(false)
    }

    const handleLoadStart = () => {
      setIsLoading(true)
      setError(null)
    }

    audio.addEventListener('loadedmetadata', handleLoadedMetadata)
    audio.addEventListener('timeupdate', handleTimeUpdate)
    audio.addEventListener('ended', handleEnded)
    audio.addEventListener('error', handleError)
    audio.addEventListener('canplay', handleCanPlay)
    audio.addEventListener('loadstart', handleLoadStart)

    return () => {
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata)
      audio.removeEventListener('timeupdate', handleTimeUpdate)
      audio.removeEventListener('ended', handleEnded)
      audio.removeEventListener('error', handleError)
      audio.removeEventListener('canplay', handleCanPlay)
      audio.removeEventListener('loadstart', handleLoadStart)
    }
  }, [trackName, onPlayStateChange])

  // Progress bar update interval
  useEffect(() => {
    if (isPlaying) {
      progressIntervalRef.current = setInterval(() => {
        if (audioRef.current) {
          setCurrentTime(audioRef.current.currentTime)
        }
      }, 100)
    } else {
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current)
      }
    }

    return () => {
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current)
      }
    }
  }, [isPlaying])

  const togglePlayPause = async () => {
    if (!previewUrl) {
      setError('No preview available')
      return
    }

    const audio = audioRef.current
    
    try {
      if (isPlaying) {
        audio.pause()
        setIsPlaying(false)
        console.log(`⏸️ [AudioPlayer] Paused: ${trackName}`)
      } else {
        // Notify parent that this track is starting to play
        if (onPlayStateChange) {
          onPlayStateChange(track)
        }
        
        await audio.play()
        setIsPlaying(true)
        console.log(`▶️ [AudioPlayer] Playing: ${trackName}`)
      }
    } catch (error) {
      setError('Failed to play preview')
      console.error(`❌ [AudioPlayer] Play error for ${trackName}:`, error)
    }
  }

  const handleProgressClick = (e) => {
    const audio = audioRef.current
    if (!audio || !duration) return

    const rect = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - rect.left
    const clickPercent = x / rect.width
    const newTime = clickPercent * duration

    audio.currentTime = newTime
    setCurrentTime(newTime)
  }

  const formatTime = (time) => {
    if (!time || isNaN(time)) return '0:00'
    const minutes = Math.floor(time / 60)
    const seconds = Math.floor(time % 60)
    return `${minutes}:${seconds.toString().padStart(2, '0')}`
  }

  const getArtistNames = () => {
    if (!artists || artists.length === 0) return 'Unknown Artist'
    if (typeof artists === 'string') {
      try {
        const parsed = JSON.parse(artists)
        return parsed.map(artist => artist.name).join(', ')
      } catch {
        return artists
      }
    }
    return artists.map(artist => artist.name).join(', ')
  }

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0

  return (
    <div className="audio-preview-player" style={{
      padding: '12px',
      background: 'rgba(255,255,255,0.05)',
      borderRadius: '8px',
      margin: '8px 0',
      border: '1px solid rgba(255,255,255,0.1)'
    }}>
      {/* Hidden audio element */}
      <audio
        ref={audioRef}
        src={previewUrl}
        preload="metadata"
      />

      {/* Track info */}
      <div style={{ marginBottom: '8px' }}>
        <div style={{ fontWeight: 'bold', fontSize: '14px', color: '#fff' }}>
          {trackName}
        </div>
        <div style={{ fontSize: '12px', color: '#888' }}>
          {getArtistNames()}
        </div>
      </div>

      {/* Controls */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        {/* Play/Pause button */}
        <button
          onClick={togglePlayPause}
          disabled={!previewUrl || isLoading}
          style={{
            width: '36px',
            height: '36px',
            borderRadius: '50%',
            border: 'none',
            background: previewUrl ? '#1DB954' : '#666',
            color: '#fff',
            cursor: previewUrl && !isLoading ? 'pointer' : 'not-allowed',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '16px',
            transition: 'all 0.2s ease'
          }}
          onMouseEnter={(e) => {
            if (previewUrl && !isLoading) {
              e.target.style.background = '#1ed760'
              e.target.style.transform = 'scale(1.05)'
            }
          }}
          onMouseLeave={(e) => {
            if (previewUrl && !isLoading) {
              e.target.style.background = '#1DB954'
              e.target.style.transform = 'scale(1)'
            }
          }}
        >
          {isLoading ? (
            <div style={{
              width: '16px',
              height: '16px',
              border: '2px solid #fff',
              borderTopColor: 'transparent',
              borderRadius: '50%',
              animation: 'spin 0.8s linear infinite'
            }}></div>
          ) : isPlaying ? '⏸️' : '▶️'}
        </button>

        {/* Progress bar */}
        <div style={{ flex: 1 }}>
          <div
            onClick={handleProgressClick}
            style={{
              height: '4px',
              background: 'rgba(255,255,255,0.2)',
              borderRadius: '2px',
              cursor: 'pointer',
              position: 'relative',
              overflow: 'hidden'
            }}
          >
            <div
              style={{
                height: '100%',
                background: '#1DB954',
                borderRadius: '2px',
                width: `${progressPercent}%`,
                transition: 'width 0.1s linear'
              }}
            />
          </div>
          
          {/* Time display */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: '10px',
            color: '#888',
            marginTop: '4px'
          }}>
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>
      </div>

      {/* Error message */}
      {error && (
        <div style={{
          marginTop: '8px',
          padding: '4px 8px',
          background: 'rgba(255,59,48,0.1)',
          border: '1px solid rgba(255,59,48,0.3)',
          borderRadius: '4px',
          fontSize: '11px',
          color: '#ff3b30'
        }}>
          {error}
        </div>
      )}

      {/* Preview availability indicator */}
      {!previewUrl && !error && (
        <div style={{
          marginTop: '8px',
          fontSize: '11px',
          color: '#888',
          fontStyle: 'italic'
        }}>
          No preview available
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

export default AudioPreviewPlayer
