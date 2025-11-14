import React from 'react'
import SongCard from './SongCard'

const SongRow = ({ title, songs }) => {
  return (
    <section className="song-row">
      <h2>{title}</h2>
      <div className="songs-container">
        {songs.map(song => (
          <SongCard key={song.id} song={song} />
        ))}
      </div>
    </section>
  )
}

export default SongRow
