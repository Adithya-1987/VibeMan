import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { playlists, songs } from '../mockData'
import SongRow from '../components/SongRow'
import { AuthContext } from '../context/AuthContext'
import { useContext } from 'react'

const Home = () => {
  const { user, session, signOut } = useContext(AuthContext)
  const [spotifyProfile, setSpotifyProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchSpotifyProfile = async () => {
      try {
        const accessToken = localStorage.getItem('spotify_access_token')
        if (accessToken) {
          const response = await fetch('https://api.spotify.com/v1/me', {
            headers: {
              'Authorization': `Bearer ${accessToken}`
            }
          })
          
          if (response.ok) {
            const profile = await response.json()
            setSpotifyProfile(profile)
          }
        }
      } catch (error) {
        console.error('Error fetching Spotify profile:', error)
      } finally {
        setLoading(false)
      }
    }

    if (session) {
      fetchSpotifyProfile()
    } else {
      setLoading(false)
    }
  }, [session])

  const handleLogout = async () => {
    await signOut()
    localStorage.removeItem('spotify_access_token')
    localStorage.removeItem('spotify_refresh_token')
    localStorage.removeItem('spotify_expires_at')
    window.location.href = '/login'
  }

  const displayName = spotifyProfile?.display_name || user?.email || 'User'
  const welcomeMessage = `Welcome, ${displayName}!`

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-green-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-white">Loading your profile...</p>
        </div>
      </div>
    )
  }

  return (
    <div>
      {/* Profile Section */}
      <div className="profile-section" style={{
        background: 'linear-gradient(135deg, rgba(29, 185, 84, 0.1) 0%, rgba(29, 185, 84, 0.05) 100%)',
        borderRadius: '12px',
        padding: '24px',
        marginBottom: '32px',
        border: '1px solid rgba(29, 185, 84, 0.2)'
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '16px'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '16px'
          }}>
            <img 
              src={spotifyProfile?.images?.[0]?.url || 'https://via.placeholder.com/60'} 
              alt="Profile" 
              style={{
                width: '60px',
                height: '60px',
                borderRadius: '50%',
                objectFit: 'cover',
                border: '2px solid #1DB954'
              }}
            />
            <div>
              <h2 style={{
                margin: '0 0 4px 0',
                fontSize: '24px',
                fontWeight: '600',
                color: '#1DB954'
              }}>
                {welcomeMessage}
              </h2>
              <p style={{
                margin: 0,
                color: '#b3b3b3',
                fontSize: '14px'
              }}>
                {spotifyProfile?.email || user?.email}
              </p>
              {spotifyProfile?.followers && (
                <p style={{
                  margin: '4px 0 0 0',
                  color: '#b3b3b3',
                  fontSize: '12px'
                }}>
                  {spotifyProfile.followers.total} followers
                </p>
              )}
            </div>
          </div>
          
          <button
            onClick={handleLogout}
            style={{
              backgroundColor: 'transparent',
              color: '#b3b3b3',
              border: '1px solid #b3b3b3',
              padding: '8px 16px',
              borderRadius: '20px',
              fontSize: '14px',
              cursor: 'pointer',
              transition: 'all 0.2s ease'
            }}
            onMouseOver={(e) => {
              e.target.style.backgroundColor = '#ff3b30'
              e.target.style.color = 'white'
              e.target.style.borderColor = '#ff3b30'
            }}
            onMouseOut={(e) => {
              e.target.style.backgroundColor = 'transparent'
              e.target.style.color = '#b3b3b3'
              e.target.style.borderColor = '#b3b3b3'
            }}
          >
            Logout
          </button>
        </div>
      </div>

      <button className="menu-btn" onClick={() => window.dispatchEvent(new Event('toggle-sidebar'))}>☰ Menu</button>
      <section className="song-row">
        <h2>Featured Playlists</h2>
        <div className="songs-container">
          {playlists.map(pl => {
            const coverSong = songs.find(s => s.id === pl.songs[0]) || songs[0]
            return (
              <Link key={pl.id} to={`/playlist/${pl.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                <div className="song-card">
                  <div className="song-cover">
                    <img src={coverSong.cover} alt={pl.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </div>
                  <div className="song-info">
                    <h4 title={pl.name}>{pl.name}</h4>
                    <p>{pl.songs.length} songs</p>
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      </section>

      <SongRow title="Trending Songs" songs={songs.slice(0, 6)} />
    </div>
  )
}

export default Home
