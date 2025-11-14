import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import './App.css'
import { PlayerProvider } from './PlayerContext'
import { AuthProvider } from './context/AuthContext'
import { SpotifyPlayerProvider } from './context/SpotifyPlayerContext'
import ErrorBoundary from './components/ErrorBoundary'

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <SpotifyPlayerProvider>
            <PlayerProvider>
              <App />
            </PlayerProvider>
          </SpotifyPlayerProvider>
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  </React.StrictMode>
)
