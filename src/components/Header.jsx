import React, { useState, useEffect, useRef } from 'react'
import { useAuth } from '../context/AuthContext'

const Header = () => {
  const { user, userProfile, signOut, isDeveloperAccount, spotifyConnected } = useAuth()
  const [open, setOpen] = useState(false)
  const dropdownRef = useRef(null)

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [])

  // Use profile data from AuthContext instead of localStorage
  const name = userProfile?.display_name || user?.user_metadata?.full_name || user?.user_metadata?.name || user?.email || 'User'
  const avatar = userProfile?.avatar_url || user?.user_metadata?.avatar_url || user?.user_metadata?.picture || `https://i.pravatar.cc/100?u=${user?.id || 'guest'}`

  const handleLogout = async () => {
    console.log('👋 [Header] User logging out...')
    try {
      await signOut()
      // Navigation is handled by AuthContext and ProtectedRoute
    } catch (error) {
      console.error('❌ [Header] Logout error:', error)
    }
  }

  const handleProfileClick = (e) => {
    e.stopPropagation()
    setOpen(!open)
    console.log('👤 [Header] Profile dropdown toggled:', !open)
  }

  const handleMenuAction = (action) => {
    console.log('🎯 [Header] Menu action:', action)
    setOpen(false)
    
    switch (action) {
      case 'profile':
        // Navigate to profile page
        window.location.hash = '#/profile'
        break
      case 'settings':
        // Navigate to settings page
        window.location.hash = '#/settings'
        break
      case 'logout':
        handleLogout()
        break
      default:
        console.log('Unknown action:', action)
    }
  }

  // Developer account warning
  useEffect(() => {
    if (isDeveloperAccount) {
      console.warn('🚨 [Header] DEVELOPER ACCOUNT DETECTED: Using developer account for testing')
    }
  }, [isDeveloperAccount])

  return (
    <header className="header">
      <div className="website-name">VibeMan</div>
      
      <div className="user-profile" onClick={handleProfileClick} style={{ position: 'relative', cursor: 'pointer' }}>
        <img 
          src={avatar} 
          alt={name} 
          style={{ 
            width: '32px', 
            height: '32px', 
            borderRadius: '50%', 
            border: spotifyConnected ? '2px solid #1DB954' : '2px solid #666',
            objectFit: 'cover'
          }} 
        />
        <span style={{ marginLeft: '8px', fontSize: '14px' }}>{name}</span>
        
        {/* Spotify connection indicator */}
        {spotifyConnected && (
          <span style={{ 
            marginLeft: '4px', 
            color: '#1DB954', 
            fontSize: '12px',
            fontWeight: 'bold'
          }}>
            ♫
          </span>
        )}
        
        {/* Developer account indicator */}
        {isDeveloperAccount && (
          <span style={{ 
            marginLeft: '4px', 
            color: '#ff6b6b', 
            fontSize: '10px',
            fontWeight: 'bold',
            background: 'rgba(255,107,107,0.1)',
            padding: '2px 4px',
            borderRadius: '4px'
          }}>
            DEV
          </span>
        )}
        
        {open && (
          <div 
            ref={dropdownRef}
            style={{ 
              position: 'absolute', 
              top: 'calc(100% + 8px)', 
              right: 0, 
              background: '#111', 
              border: '1px solid #2a2a2a', 
              borderRadius: 8, 
              padding: 8, 
              minWidth: 160, 
              zIndex: 1001,
              boxShadow: '0 4px 12px rgba(0,0,0,0.3)'
            }}
          >
            <button 
              onClick={() => handleMenuAction('profile')}
              style={{ 
                width: '100%', 
                background: 'transparent', 
                color: '#fff', 
                border: 'none', 
                textAlign: 'left', 
                padding: '8px 10px', 
                cursor: 'pointer',
                borderRadius: '4px',
                fontSize: '14px'
              }}
              onMouseEnter={(e) => e.target.style.background = '#2a2a2a'}
              onMouseLeave={(e) => e.target.style.background = 'transparent'}
            >
              👤 Profile
            </button>
            
            <button 
              onClick={() => handleMenuAction('settings')}
              style={{ 
                width: '100%', 
                background: 'transparent', 
                color: '#fff', 
                border: 'none', 
                textAlign: 'left', 
                padding: '8px 10px', 
                cursor: 'pointer',
                borderRadius: '4px',
                fontSize: '14px'
              }}
              onMouseEnter={(e) => e.target.style.background = '#2a2a2a'}
              onMouseLeave={(e) => e.target.style.background = 'transparent'}
            >
              ⚙️ Settings
            </button>
            
            {/* Show Spotify status */}
            <div style={{ 
              padding: '8px 10px', 
              fontSize: '12px', 
              color: '#888', 
              borderTop: '1px solid #2a2a2a',
              marginTop: '4px'
            }}>
              Spotify: {spotifyConnected ? '✅ Connected' : '❌ Not connected'}
            </div>
            
            <button 
              onClick={() => handleMenuAction('logout')}
              style={{ 
                width: '100%', 
                background: 'transparent', 
                color: '#ff6b6b', 
                border: 'none', 
                textAlign: 'left', 
                padding: '8px 10px', 
                cursor: 'pointer',
                borderRadius: '4px',
                fontSize: '14px',
                borderTop: '1px solid #2a2a2a',
                marginTop: '4px'
              }}
              onMouseEnter={(e) => e.target.style.background = 'rgba(255,107,107,0.1)'}
              onMouseLeave={(e) => e.target.style.background = 'transparent'}
            >
              🚪 Logout
            </button>
          </div>
        )}
      </div>
    </header>
  )
}

export default Header
