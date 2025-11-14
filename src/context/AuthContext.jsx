import React, { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { supabase } from '../lib/supabaseClient'

const log = (...args) => console.log('[Auth]', ...args)
const logError = (...args) => console.error('[Auth]', ...args)

console.debug('[AuthContext] AuthProvider initialized, no navigation logic here.');

export const AuthContext = createContext(null)

export const AuthProvider = ({ children }) => {
  const [session, setSession] = useState(null)
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [initialChecked, setInitialChecked] = useState(false)
  const [userProfile, setUserProfile] = useState(null)
  const [spotifyConnected, setSpotifyConnected] = useState(false)


  // Fetch user profile from Supabase
  const fetchUserProfile = useCallback(async (userId) => {
    try {
      log('Fetching user profile for:', userId)
      const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('id', userId)
        .single()

      if (error) {
        logError('Error fetching user profile:', error)
        return null
      }

      log('User profile fetched:', data)
      setUserProfile(data)
      setSpotifyConnected(data?.spotify_connected || false)
      return data
    } catch (error) {
      logError('Exception fetching user profile:', error)
      return null
    }
  }, [])

  // Get Spotify tokens for current user
  const getSpotifyTokens = useCallback(async () => {
    if (!user) {
      logError('Cannot get Spotify tokens: No user logged in')
      return null
    }

    try {
      log('Getting Spotify tokens for user:', user.id)
      const { data, error } = await supabase
        .from('spotify_tokens')
        .select('*')
        .eq('user_id', user.id)
        .single()

      if (error) {
        if (error.code === 'PGRST116') {
          log('No Spotify tokens found for user')
          return null
        }
        logError('Error getting Spotify tokens:', error)
        return null
      }

      log('Spotify tokens found for user')
      return data
    } catch (error) {
      logError('Exception getting Spotify tokens:', error)
      return null
    }
  }, [user])

  const handleAuthStateChange = useCallback(async (event, session) => {
    log(`🔄 Auth state changed: ${event}, session:`, session?.user?.email || 'none')
    setSession(session ?? null)
    setUser(session?.user ?? null)
    
    if (event === 'SIGNED_IN' && session?.user) {
      log('✅ User signed in:', session.user.email)
      await fetchUserProfile(session.user.id)
      
      // Clean up URL after successful auth
      if (window.location.hash.includes('access_token') || window.location.search.includes('code=')) {
        setTimeout(() => {
          window.history.replaceState({}, document.title, window.location.pathname)
          log('Cleaned up auth URL')
        }, 1000)
      }
    } else if (event === 'SIGNED_OUT') {
      log('👋 User signed out')
      setUserProfile(null)
      setSpotifyConnected(false)
      // Clear any cached Spotify data
      localStorage.removeItem('spotify_access_token')
      localStorage.removeItem('spotify_refresh_token')
      localStorage.removeItem('spotify_expires_at')
    }
  }, [fetchUserProfile])

  useEffect(() => {
    let mounted = true
    let authListener = null

    const init = async () => {
      try {
        log('🚀 Initializing authentication...')
        
        // Get initial session
        const { data, error } = await supabase.auth.getSession()
        
        if (error) {
          console.error('[AuthContext] getSession error:', error)
          throw error
        }
        
        if (!mounted) return
        
        log('📋 Initial session check:', data.session ? `found (${data.session.user.email})` : 'not found')
        
        setSession(data.session ?? null)
        setUser(data.session?.user ?? null)
        
        if (data.session?.user) {
          await fetchUserProfile(data.session.user.id)
        }
        
        setInitialChecked(true)
        
        const { subscription } = supabase.auth.onAuthStateChange((_event, currentSession) => {
          console.debug('[AuthContext] onAuthStateChange', _event, currentSession)
          setSession(currentSession ?? null)
          setUser(currentSession?.user ?? null)
        })
        
        authListener = subscription
      } catch (err) {
        console.error('[AuthContext] getSession error:', err)
        if (mounted) {
          setSession(null)
          setUser(null)
          setUserProfile(null)
          setSpotifyConnected(false)
          setInitialChecked(true)
        }
      }
    }

    init()

    return () => {
      mounted = false
      if (authListener?.unsubscribe) {
        authListener.unsubscribe()
      }
    }
  }, [fetchUserProfile])

  // -------------------------------------------------------------
  // ✅  SIGN IN WITH SPOTIFY (Fixed to force user authentication)
  // -------------------------------------------------------------
  const signInWithSpotify = async () => {
    // Clear any existing tokens to force fresh authentication
    localStorage.removeItem('spotify_access_token')
    localStorage.removeItem('spotify_refresh_token')
    localStorage.removeItem('spotify_expires_at')
    
    log('🎵 Starting Spotify OAuth flow (forcing fresh authentication)')

    const redirectTo = `${window.location.origin}/spotify-auth-success.html`
    console.debug('[Auth] signIn redirectTo', redirectTo)

    await supabase.auth.signInWithOAuth({
      provider: 'spotify',
      options: {
        redirectTo,
        scopes: 'user-read-email user-read-private user-library-read user-read-recently-played',
        queryParams: { show_dialog: 'true' }
      }
    })
  }

  
  // -------------------------------------------------------------
  // ✅  SIGN OUT
  // -------------------------------------------------------------
  const signOut = async () => {
    await supabase.auth.signOut()
    setSession(null)
    setUser(null)
    setUserProfile(null)
    setSpotifyConnected(false)
    // Navigation will be handled by components calling this function
  }

  // Update user profile
  const updateUserProfile = useCallback(async (updates) => {
    if (!user) {
      logError('Cannot update profile: No user logged in')
      return { error: new Error('No user logged in') }
    }

    try {
      log('Updating user profile:', updates)
      const { data, error } = await supabase
        .from('user_profiles')
        .upsert({
          id: user.id,
          ...updates,
          updated_at: new Date().toISOString()
        })
        .select()
        .single()

      if (error) {
        logError('Error updating user profile:', error)
        return { error }
      }

      log('User profile updated successfully:', data)
      setUserProfile(data)
      return { data, error: null }
    } catch (error) {
      logError('Exception updating user profile:', error)
      return { error }
    }
  }, [user])

  const value = {
    session,
    user,
    loading,
    initialChecked,
    userProfile,
    spotifyConnected,
    signInWithSpotify,
    signOut,
    getSpotifyTokens,
    updateUserProfile,
    fetchUserProfile
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)