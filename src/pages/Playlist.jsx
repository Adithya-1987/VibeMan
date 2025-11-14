import React from 'react'
import { useParams } from 'react-router-dom'
import { playlists, songs } from '../mockData'
import SongRow from '../components/SongRow'

const Playlist = () => {
  const { id } = useParams()
  const playlist = playlists.find(p => String(p.id) === String(id))
  const playlistSongs = (playlist?.songs || []).map(sid => songs.find(s => s.id === sid)).filter(Boolean)

  if (!playlist) {
    return <div><h2>Playlist not found</h2></div>
  }

  return (
    <div>
      <button className="menu-btn" onClick={() => window.dispatchEvent(new Event('toggle-sidebar'))}>☰ Menu</button>
      <section className="song-row">
        <h2>{playlist.name}</h2>
      </section>
      <SongRow title="Songs" songs={playlistSongs} />
    </div>
  )
}

export default Playlist
