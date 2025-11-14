import React from 'react'
import { useSpotifyAPI } from '../hooks/useSpotifyAPI'
import { useAuth } from '../context/AuthContext'
import TrackList from '../components/TrackList'

const History = () => {
  const { signInWithSpotify } = useAuth()
  const { loading, connected, recent } = useSpotifyAPI()

  if (loading) {
    return (
      <div>
        <button className="menu-btn" onClick={() => window.dispatchEvent(new Event('toggle-sidebar'))}>☰ Menu</button>
        <h2 style={{ marginBottom: 20 }}>Loading history…</h2>
      </div>
    )
  }

  if (!connected) {
    return (
      <div>
        <button className="menu-btn" onClick={() => window.dispatchEvent(new Event('toggle-sidebar'))}>☰ Menu</button>
        <div className="login-card" style={{ maxWidth: 520 }}>
          <h2 style={{ marginBottom: 10 }}>Connect Spotify to view your History</h2>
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
      <h2 style={{ marginBottom: 20 }}>Listening History</h2>
      <TrackList tracks={recent} variant="recent" />
    </div>
  )
}

export default History
