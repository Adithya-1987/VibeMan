import React, { createContext, useContext, useMemo, useState } from 'react'
import { songs as allSongs } from './mockData'

const PlayerContext = createContext(null)

export const PlayerProvider = ({ children }) => {
  const [currentSong, setCurrentSongState] = useState(allSongs[0])
  const [isPlaying, setIsPlaying] = useState(false)
  const [progress, setProgress] = useState(0)

  const setCurrentSong = (song) => {
    setCurrentSongState(song)
    setIsPlaying(true)
    setProgress(0)
  }

  const togglePlayPause = () => setIsPlaying(p => !p)

  const playNext = () => {
    const idx = allSongs.findIndex(s => s.id === currentSong?.id)
    const next = allSongs[(idx + 1) % allSongs.length]
    setCurrentSong(next)
  }

  const playPrev = () => {
    const idx = allSongs.findIndex(s => s.id === currentSong?.id)
    const prev = allSongs[(idx - 1 + allSongs.length) % allSongs.length]
    setCurrentSong(prev)
  }

  const value = useMemo(() => ({
    currentSong,
    isPlaying,
    setCurrentSong,
    togglePlayPause,
    playNext,
    playPrev,
    progress,
    setProgress
  }), [currentSong, isPlaying, progress])

  return (
    <PlayerContext.Provider value={value}>
      {children}
    </PlayerContext.Provider>
  )
}

export const usePlayer = () => useContext(PlayerContext)
