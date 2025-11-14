import React from 'react'
import { NavLink } from 'react-router-dom'

const Sidebar = ({ open, onClose }) => {
  return (
    <aside className={`sidebar ${open ? 'open' : ''}`}>
      <h3>Browse</h3>
      <ul>
        <li><NavLink to="/" onClick={onClose} style={{ display: 'block', width: '100%', color: 'inherit', textDecoration: 'none' }}>Home</NavLink></li>
        <li><NavLink to="/search" onClick={onClose} style={{ display: 'block', width: '100%', color: 'inherit', textDecoration: 'none' }}>Search</NavLink></li>
        <li><NavLink to="/library" onClick={onClose} style={{ display: 'block', width: '100%', color: 'inherit', textDecoration: 'none' }}>Library</NavLink></li>
        <li><NavLink to="/playlist/1" onClick={onClose} style={{ display: 'block', width: '100%', color: 'inherit', textDecoration: 'none' }}>Playlists</NavLink></li>
        <li><NavLink to="/liked" onClick={onClose} style={{ display: 'block', width: '100%', color: 'inherit', textDecoration: 'none' }}>Liked Songs</NavLink></li>
        <li><NavLink to="/history" onClick={onClose} style={{ display: 'block', width: '100%', color: 'inherit', textDecoration: 'none' }}>History</NavLink></li>
        <li><NavLink to="/downloads" onClick={onClose} style={{ display: 'block', width: '100%', color: 'inherit', textDecoration: 'none' }}>Downloads</NavLink></li>
      </ul>
    </aside>
  )
}

export default Sidebar
