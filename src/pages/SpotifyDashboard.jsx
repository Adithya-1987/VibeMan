import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

const SpotifyDashboard = () => {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [profile, setProfile] = useState(null)
  const [playlists, setPlaylists] = useState([])
  const [recent, setRecent] = useState([])
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState([])

  const getAccessToken = () => {
    // Prefer localStorage from HTML flow; fallback to Supabase session
    const local = localStorage.getItem('spotify_access_token')
    if (local) return local
    // Fallback: try to read from Supabase session if available
    if (window.supabase) {
      // eslint-disable-next-line no-undef
      const { data } = window.supabase.auth.getSession()
      return data?.session?.provider_token || data?.session?.providerAccessToken
    }
    return null
  }

  const fetchSpotify = async (url) => {
    const token = getAccessToken()
    if (!token) throw new Error('No access token')
    const res = await fetch(`https://api.spotify.com/v1${url}`, {
      headers: { Authorization: `Bearer ${token}` }
    })
    if (!res.ok) throw new Error(`Spotify API error: ${res.status}`)
    return res.json()
  }

  useEffect(() => {
    let active = true
    const init = async () => {
      try {
        const [prof, pl, rp] = await Promise.all([
          fetchSpotify('/me'),
          fetchSpotify('/me/playlists?limit=20'),
          fetchSpotify('/me/player/recently-played?limit=10')
        ])
        if (active) {
          setProfile(prof)
          setPlaylists(pl.items || [])
          setRecent(rp.items || [])
        }
      } catch (e) {
        if (active) setError(e)
      } finally {
        if (active) setLoading(false)
      }
    }
    init()
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([])
      return
    }
    let active = true
    const timer = setTimeout(async () => {
      try {
        const data = await fetchSpotify(`/search?q=${encodeURIComponent(searchQuery)}&type=track,artist,album&limit=20`)
        if (active) setSearchResults(data.tracks?.items || [])
      } catch (e) {
        if (active) setError(e)
      }
    }, 400)
    return () => { active = false; clearTimeout(timer) }
  }, [searchQuery])

  if (loading) {
    return (
      <div>
        <button className="menu-btn" onClick={() => window.dispatchEvent(new Event('toggle-sidebar'))}>☰ Menu</button>
        <h2 style={{ marginBottom: 20 }}>Loading Spotify data…</h2>
      </div>
    )
  }

  if (error) {
    return (
      <div>
        <button className="menu-btn" onClick={() => window.dispatchEvent(new Event('toggle-sidebar'))}>☰ Menu</button>
        <h2 style={{ marginBottom: 10 }}>Failed to load Spotify data</h2>
        <p style={{ color: '#ff8a8a' }}>{String(error)}</p>
        <button className="btn btn-spotify" onClick={() => navigate('/spotify-login')} style={{ marginTop: 16 }}>Try again</button>
      </div>
    )
  }

  return (
    <div>
      <button className="menu-btn" onClick={() => window.dispatchEvent(new Event('toggle-sidebar'))}>☰ Menu</button>

      <section className="song-row">
        <h2>Welcome back, {profile?.display_name || profile?.id}</h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 8 }}>
          <img src={profile?.images?.[0]?.url || 'https://via.placeholder.com/48'} alt="avatar" style={{ width: 48, height: 48, borderRadius: '50%' }} />
          <div>
            <p style={{ margin: 0, fontWeight: 600 }}>{profile?.display_name}</p>
            <p style={{ margin: 0, color: '#b5b5b5', fontSize: '0.85rem' }}>{profile?.email}</p>
          </div>
        </div>
      </section>

      <section className="song-row">
        <h2>Your Playlists</h2>
        <div className="songs-container">
          {playlists.map(pl => (
            <div key={pl.id} className="song-card" title={pl.name}>
              <div className="song-cover">
                <img src={pl.images?.[0]?.url || 'https://via.placeholder.com/300x300?text=Playlist'} alt={pl.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              </div>
              <div className="song-info">
                <h4>{pl.name}</h4>
                <p>{pl.tracks?.total ?? 0} tracks</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="song-row">
        <h2>Recently Played</h2>
        <div className="songs-container">
          {recent.map(item => {
            const tr = item?.track
            if (!tr) return null
            return (
              <div key={tr.id} className="song-card" title={tr.name}>
                <div className="song-cover">
                  <img src={tr.album?.images?.[0]?.url || 'https://via.placeholder.com/300x300?text=Track'} alt={tr.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
                <div className="song-info">
                  <h4>{tr.name}</h4>
                  <p>{tr.artists?.map(a => a.name).join(', ')}</p>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      <section className="song-row">
        <h2>Search</h2>
        <input
          type="text"
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          placeholder="Search tracks, artists, albums..."
          style={{
            width: '100%',
            padding: '12px 16px',
            borderRadius: 8,
            border: '1px solid rgba(176, 38, 255, 0.4)',
            background: 'rgba(21, 21, 32, 0.6)',
            color: '#fff',
            marginBottom: 20
          }}
        />
        <div className="songs-container">
          {searchResults.map(tr => (
            <div key={tr.id} className="song-card" title={tr.name}>
              <div className="song-cover">
                <img src={tr.album?.images?.[0]?.url || 'https://via.placeholder.com/300x300?text=Track'} alt={tr.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              </div>
              <div className="song-info">
                <h4>{tr.name}</h4>
                <p>{tr.artists?.map(a => a.name).join(', ')}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

export default SpotifyDashboard
