import React, { useEffect, useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabaseClient'
import { saveSpotifyTokens } from '../utils/supabase'

const AuthCallback = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const { user } = useAuth()
  const [status, setStatus] = useState('Processing authentication...')
  const [isError, setIsError] = useState(false)

  useEffect(() => {
    const finalize = async () => {
      try {
        // Check for OAuth errors in URL
        const params = new URLSearchParams(location.search)
        const hashParams = new URLSearchParams(location.hash.substring(1))
        const error = params.get('error') || hashParams.get('error')
        const errorDescription = params.get('error_description') || hashParams.get('error_description')

        if (error) {
          console.error('OAuth error:', { error, errorDescription })
          setStatus(`Authentication failed: ${errorDescription || error}`)
          setIsError(true)
          setTimeout(() => navigate('/login', { replace: true }), 3000)
          return
        }

        setStatus('Finalizing session...')
        
        if (supabase && typeof supabase.auth?.exchangeCodeForSession === 'function') {
          await supabase.auth.exchangeCodeForSession(window.location.href)
        } else if (supabase) {
          await supabase.auth.getSession()
        }

        setStatus('Saving Spotify tokens...')
        
        // Try to persist tokens for Spotify if present
        if (supabase) {
          const { data } = await supabase.auth.getSession()
          const session = data?.session
          
          if (!session) {
            throw new Error('No session found after authentication')
          }

          const accessToken = session?.provider_token || session?.providerAccessToken
          const refreshToken = session?.provider_refresh_token || session?.providerRefreshToken
          const expiresIn = session?.expires_in || null
          const uid = session?.user?.id
          
          if (uid && accessToken) {
            const result = await saveSpotifyTokens({ userId: uid, accessToken, refreshToken, expiresIn })
            if (result.error) {
              console.warn('Failed to save Spotify tokens:', result.error)
              // Continue anyway - tokens are stored in localStorage
            }
          }
        }

        setStatus('Authentication successful! Redirecting...')
        setTimeout(() => navigate('/', { replace: true }), 1500)
        
      } catch (e) {
        console.error('Auth callback error:', e)
        setStatus(`Authentication error: ${e.message}`)
        setIsError(true)
        setTimeout(() => navigate('/login', { replace: true }), 3000)
      }
    }

    if (user) {
      setStatus('Already authenticated! Redirecting...')
      setTimeout(() => navigate('/', { replace: true }), 1000)
    } else {
      finalize()
    }
  }, [user, navigate, location])

  return (
    <div className="login-page">
      <div className="login-card">
        <div style={{ textAlign: 'center', marginBottom: '20px' }}>
          <div className={`w-12 h-12 border-4 ${isError ? 'border-red-500' : 'border-green-500'} border-t-transparent rounded-full animate-spin mx-auto mb-4`}></div>
          <h2 style={{ marginBottom: 8, color: isError ? '#ff3b30' : '#1DB954' }}>
            {isError ? 'Authentication Failed' : 'Completing Sign In'}
          </h2>
          <p style={{ color: isError ? '#ff6b6b' : '#b5b5b5' }}>{status}</p>
        </div>
      </div>
    </div>
  )
}

export default AuthCallback
