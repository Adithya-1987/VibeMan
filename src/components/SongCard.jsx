import React from 'react'
import { usePlayer } from '../PlayerContext'
import { useSpotifyAPI } from '../hooks/useSpotifyAPI'
import { useSpotifyPlayer } from '../context/SpotifyPlayerContext'

const SongCard = ({ song, onClick }) => {
  const { setCurrentSong } = usePlayer()
  const { connected } = useSpotifyAPI()
  const sp = useSpotifyPlayer()

  const handleClick = async () => {
    if (onClick) return onClick()
    if (connected && song?.uri && sp?.playUris) {
      await sp.playUris([song.uri])
      return
    }
    setCurrentSong(song)
  }

  return (
    <div className="song-card" onClick={handleClick}>
      <div className="song-cover">
        <img src={song.cover} alt={song.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      </div>
      <div className="song-info">
        <h4 title={song.title}>{song.title}</h4>
        <p title={song.artist}>{song.artist}</p>
      </div>
    </div>
  )
}

export default SongCard
