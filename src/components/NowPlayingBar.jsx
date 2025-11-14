import React, { useEffect, useMemo } from 'react'
import { usePlayer } from '../PlayerContext'
import { useSpotifyAPI } from '../hooks/useSpotifyAPI'
import { useSpotifyPlayer } from '../context/SpotifyPlayerContext'

const NowPlayingBar = () => {
  const { currentSong, isPlaying, togglePlayPause, playNext, playPrev, progress, setProgress } = usePlayer()
  const { connected } = useSpotifyAPI()
  const sp = useSpotifyPlayer()

  useEffect(() => {
    if (connected && sp?.state) return // Spotify player drives progress
    if (!isPlaying) return
    const id = setInterval(() => {
      setProgress(p => (p >= 100 ? 0 : p + 1))
    }, 300)
    return () => clearInterval(id)
  }, [connected, sp?.state, isPlaying, setProgress])

  const handleSeek = async (e) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const pct = ((e.clientX - rect.left) / rect.width) * 100
    if (connected && sp?.state) {
      const duration = sp.state?.duration || 0
      await sp.seek(Math.floor((pct / 100) * duration))
    } else {
      setProgress(Math.max(0, Math.min(100, pct)))
    }
  }

  const nowPlaying = useMemo(() => {
    if (connected && sp?.state?.track_window?.current_track) {
      const t = sp.state.track_window.current_track
      return {
        title: t.name,
        artist: (t.artists || []).map(a => a.name).join(', '),
        cover: t.album?.images?.[0]?.url
      }
    }
    return currentSong ? { title: currentSong.title, artist: currentSong.artist } : null
  }, [connected, sp?.state, currentSong])

  const progressPct = useMemo(() => {
    if (connected && sp?.state) {
      const pos = sp.state?.position || 0
      const dur = sp.state?.duration || 0
      return dur > 0 ? Math.min(100, Math.max(0, (pos / dur) * 100)) : 0
    }
    return progress
  }, [connected, sp?.state, progress])

  return (
    <div className="now-playing">
      <div className="now-playing-info">
        <span>♪</span>
        <div>
          <h4>{nowPlaying?.title || 'Nothing Playing'}</h4>
          <p>{nowPlaying?.artist || '—'}</p>
        </div>
      </div>

      <div className="player-controls">
        <button onClick={connected ? sp?.previous : playPrev} aria-label="Previous">⏮</button>
        <button className="play-pause" onClick={connected ? (sp?.state?.paused ? sp?.resume : sp?.pause) : togglePlayPause} aria-label="Play/Pause">
          {connected ? (sp?.state?.paused ? '▶' : '⏸') : (isPlaying ? '⏸' : '▶')}
        </button>
        <button onClick={connected ? sp?.next : playNext} aria-label="Next">⏭</button>
      </div>

      <div className="progress-bar" onClick={handleSeek}>
        <div className="progress" style={{ width: `${progressPct}%` }} />
      </div>
    </div>
  )
}

export default NowPlayingBar
