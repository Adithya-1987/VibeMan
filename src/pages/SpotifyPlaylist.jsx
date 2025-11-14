import React, { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useSpotifyAPI } from '../hooks/useSpotifyAPI'
import TrackList from '../components/TrackList'

const SpotifyPlaylist = () => {
  const { id } = useParams()
  const { connected, accessToken } = useSpotifyAPI()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [playlist, setPlaylist] = useState(null)

  useEffect(() => {
    let active = true
    const run = async () => {
      if (!accessToken) {
        setLoading(false)
        return
      }
      try {
        const headers = { Authorization: `Bearer ${accessToken}` }
        const res = await fetch(`https://api.spotify.com/v1/playlists/${id}` , { headers })
        if (!res.ok) throw new Error('Failed to load playlist')
        const data = await res.json()
        if (active) setPlaylist(data)
      } catch (e) {
        if (active) setError(e)
      } finally {
        if (active) setLoading(false)
      }
    }
    run()
    return () => { active = false }
  }, [id, accessToken])

  if (!connected) {
    return (
      <div>
        <button className="menu-btn" onClick={() => window.dispatchEvent(new Event('toggle-sidebar'))}>☰ Menu</button>
        <h2 style={{ marginBottom: 10 }}>Connect Spotify to view playlists</h2>
      </div>
    )
  }

  if (loading) {
    return (
      <div>
        <button className="menu-btn" onClick={() => window.dispatchEvent(new Event('toggle-sidebar'))}>☰ Menu</button>
        <h2 style={{ marginBottom: 20 }}>Loading playlist…</h2>
      </div>
    )
  }

  if (error || !playlist) {
    return (
      <div>
        <button className="menu-btn" onClick={() => window.dispatchEvent(new Event('toggle-sidebar'))}>☰ Menu</button>
        <h2 style={{ marginBottom: 10 }}>Could not load playlist</h2>
      </div>
    )
  }

  return (
    <div>
      <button className="menu-btn" onClick={() => window.dispatchEvent(new Event('toggle-sidebar'))}>☰ Menu</button>
      <section className="song-row">
        <h2>{playlist?.name}</h2>
      </section>
      <TrackList tracks={playlist?.tracks?.items || []} variant="recent" />
    </div>
  )
}

export default SpotifyPlaylist
