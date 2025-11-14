import React from 'react'
import PlaylistGrid from '../components/PlaylistGrid'
import { useSpotifyAPI } from '../hooks/useSpotifyAPI'
import { useAuth } from '../context/AuthContext'
import TrackList from '../components/TrackList'

const Dashboard = () => {
  const { signInWithSpotify } = useAuth()
  const { loading, connected, playlists, recent, top, error } = useSpotifyAPI()

  if (loading) {
    return (
      <div>
        <button className="menu-btn" onClick={() => window.dispatchEvent(new Event('toggle-sidebar'))}>☰ Menu</button>
        <h2 style={{ marginBottom: 20 }}>Loading your music…</h2>
      </div>
    )
  }

  if (error) {
    return (
      <div>
        <button className="menu-btn" onClick={() => window.dispatchEvent(new Event('toggle-sidebar'))}>☰ Menu</button>
        <h2 style={{ marginBottom: 10 }}>Something went wrong</h2>
        <p style={{ color: '#ff8a8a' }}>{String(error)}</p>
      </div>
    )
  }

  if (!connected) {
    return (
      <div>
        <button className="menu-btn" onClick={() => window.dispatchEvent(new Event('toggle-sidebar'))}>☰ Menu</button>
        <div className="login-card" style={{ maxWidth: 520 }}>
          <h2 style={{ marginBottom: 10 }}>Connect your Spotify account</h2>
          <p style={{ marginBottom: 16, color: '#b5b5b5' }}>Sign in with Spotify to load your playlists, top songs, and listening history.</p>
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

      <PlaylistGrid playlists={playlists} />

      <section className="song-row">
        <h2>Recently Played</h2>
        <TrackList tracks={recent} variant="recent" />
      </section>

      <section className="song-row">
        <h2>Your Top Songs</h2>
        <TrackList tracks={top} variant="top" />
      </section>
    </div>
  )
}

export default Dashboard
