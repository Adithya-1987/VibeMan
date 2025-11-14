import React, { useEffect, useState } from 'react'
import { searchSongs } from '../api/spotify'
import SongCard from '../components/SongCard'
import { useSpotifyAPI } from '../hooks/useSpotifyAPI'

const Search = () => {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const { connected, accessToken } = useSpotifyAPI()

  useEffect(() => {
    let active = true
    const run = async () => {
      if (connected && accessToken && query.trim().length > 0) {
        try {
          const res = await fetch(`https://api.spotify.com/v1/search?type=track&limit=20&q=${encodeURIComponent(query)}`, {
            headers: { Authorization: `Bearer ${accessToken}` }
          })
          if (!res.ok) throw new Error('Search failed')
          const data = await res.json()
          const items = data?.tracks?.items || []
          if (active) setResults(items.map(t => ({
            id: t.id,
            title: t.name,
            artist: t.artists?.map(a => a.name).join(', '),
            cover: t.album?.images?.[0]?.url,
            uri: t.uri
          })))
          return
        } catch (_) {}
      }

      // Fallback to mock search
      const r = await searchSongs(query)
      if (active) setResults(r)
    }
    run()
    return () => { active = false }
  }, [query, connected, accessToken])

  return (
    <div>
      <button className="menu-btn" onClick={() => window.dispatchEvent(new Event('toggle-sidebar'))}>☰ Menu</button>
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search songs..."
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
        {results.map(song => (
          <SongCard key={song.id} song={song} />
        ))}
      </div>
    </div>
  )
}

export default Search
