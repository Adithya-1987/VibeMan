import React from 'react'
import { Link } from 'react-router-dom'

const PlaylistGrid = ({ playlists = [] }) => {
  if (!playlists?.length) return null
  return (
    <section className="song-row">
      <h2>Your Playlists</h2>
      <div className="songs-container">
        {playlists.map(pl => (
          <Link key={pl.id} to={`/playlist/spotify/${pl.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
            <div className="song-card" title={pl.name}>
              <div className="song-cover">
                <img src={pl.images?.[0]?.url || 'https://via.placeholder.com/300x300?text=Playlist'} alt={pl.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              </div>
              <div className="song-info">
                <h4>{pl.name}</h4>
                <p>{pl.tracks?.total ?? 0} tracks</p>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  )
}

export default PlaylistGrid
