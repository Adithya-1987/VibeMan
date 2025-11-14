import { songs } from '../mockData'

export const searchSongs = async (query) => {
  const q = (query || '').toLowerCase()
  if (!q) return songs
  return songs.filter(song =>
    song.title.toLowerCase().includes(q) ||
    song.artist.toLowerCase().includes(q)
  )
}
