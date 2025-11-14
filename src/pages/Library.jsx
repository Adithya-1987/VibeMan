import React from 'react'
import PlaylistGrid from '../components/PlaylistGrid'
import TrackList from '../components/TrackList'
import { useSpotifyAPI } from '../hooks/useSpotifyAPI'
import { useAuth } from '../context/AuthContext'

const Library = () => {
  const { signInWithSpotify } = useAuth()
  const { loading, connected, playlists, liked } = useSpotifyAPI()

  if (loading) {
    return (
      <div>
        <button className="menu-btn" onClick={() => window.dispatchEvent(new Event('toggle-sidebar'))}>☰ Menu</button>
        <h2 style={{ marginBottom: 20 }}>Loading your library…</h2>
      </div>
    )
  }

  if (!connected) {
    return (
      <div>
        <button className="menu-btn" onClick={() => window.dispatchEvent(new Event('toggle-sidebar'))}>☰ Menu</button>
        <div className="login-card" style={{ maxWidth: 520 }}>
          <h2 style={{ marginBottom: 10 }}>Connect Spotify to view your Library</h2>
          <p style={{ marginBottom: 16, color: '#b5b5b5' }}>We’ll load your playlists and liked songs.</p>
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
        <h2>Liked Songs</h2>
        <TrackList tracks={liked} variant="liked" />
      </section>
    </div>
  )
}

export default Library
