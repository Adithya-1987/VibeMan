import React from 'react'

const Downloads = () => {
  return (
    <div>
      <button className="menu-btn" onClick={() => window.dispatchEvent(new Event('toggle-sidebar'))}>☰ Menu</button>
      <h2 style={{ marginBottom: 20 }}>Downloads</h2>
      <ul>
        <li>Feature coming soon...</li>
      </ul>
    </div>
  )
}

export default Downloads
