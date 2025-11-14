import { supabase } from '../../lib/supabaseClient.js'

// Helper function to get user's Spotify tokens
const getUserSpotifyTokens = async (supabaseClient) => {
  const { data: { user }, error: authError } = await supabaseClient.auth.getUser()
  
  if (authError || !user) {
    throw new Error('User not authenticated')
  }

  const { data: tokens, error } = await supabaseClient
    .from('spotify_tokens')
    .select('*')
    .eq('user_id', user.id)
    .single()

  if (error) {
    if (error.code === 'PGRST116') {
      throw new Error('user_not_connected_spotify')
    }
    throw new Error(`Failed to get tokens: ${error.message}`)
  }

  return { user, tokens }
}

// Helper function to refresh Spotify tokens if needed
const refreshSpotifyToken = async (supabaseClient, refreshToken) => {
  try {
    const response = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${Buffer.from(`${process.env.SPOTIFY_CLIENT_ID}:${process.env.SPOTIFY_CLIENT_SECRET}`).toString('base64')}`
      },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: refreshToken
      })
    })

    if (!response.ok) {
      throw new Error(`Token refresh failed: ${response.status}`)
    }

    const tokenData = await response.json()
    
    // Update tokens in database
    const { data: { user } } = await supabaseClient.auth.getUser()
    
    await supabaseClient
      .from('spotify_tokens')
      .upsert({
        user_id: user.id,
        access_token: tokenData.access_token,
        refresh_token: tokenData.refresh_token || refreshToken,
        expires_at: new Date(Date.now() + tokenData.expires_in * 1000).toISOString()
      })

    return tokenData.access_token
  } catch (error) {
    console.error('Token refresh error:', error)
    throw error
  }
}

// Helper function to make authenticated Spotify API calls
const spotifyApiCall = async (supabaseClient, endpoint, options = {}) => {
  const { user, tokens } = await getUserSpotifyTokens(supabaseClient)
  
  let accessToken = tokens.access_token
  
  // Check if token is expired and refresh if needed
  const expiresAt = new Date(tokens.expires_at)
  if (expiresAt <= new Date()) {
    console.log('Token expired, refreshing...')
    accessToken = await refreshSpotifyToken(supabaseClient, tokens.refresh_token)
  }

  const url = `https://api.spotify.com/v1${endpoint}`
  const response = await fetch(url, {
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...options.headers
    },
    ...options
  })

  if (response.status === 401) {
    // Try refreshing token once
    try {
      accessToken = await refreshSpotifyToken(supabaseClient, tokens.refresh_token)
      
      const retryResponse = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
          ...options.headers
        },
        ...options
      })

      if (!retryResponse.ok) {
        throw new Error(`Spotify API error: ${retryResponse.status}`)
      }

      return retryResponse.json()
    } catch (refreshError) {
      throw new Error('Token refresh failed, user needs to re-authenticate')
    }
  }

  if (!response.ok) {
    throw new Error(`Spotify API error: ${response.status}`)
  }

  return response.json()
}

// Sync liked songs
export async function syncLikedSongs(supabaseClient, limit = 50, offset = 0) {
  try {
    console.log(`🎵 Syncing liked songs for user (limit: ${limit}, offset: ${offset})`)
    
    const { user } = await getUserSpotifyTokens(supabaseClient)
    const data = await spotifyApiCall(supabaseClient, `/me/tracks?limit=${limit}&offset=${offset}`)
    
    const tracks = data.items.map(item => ({
      supabase_user_id: user.id,
      spotify_track_id: item.track.id,
      track_name: item.track.name,
      artists: JSON.stringify(item.track.artists),
      album: JSON.stringify(item.track.album),
      preview_url: item.track.preview_url,
      external_url: item.track.external_urls.spotify,
      duration_ms: item.track.duration_ms,
      added_at: item.added_at
    }))

    // Upsert tracks to database with deduplication
    const { data: upsertedData, error } = await supabaseClient
      .from('liked_songs')
      .upsert(tracks, { 
        onConflict: 'user_id,spotify_track_id',
        ignoreDuplicates: false 
      })
      .select()

    if (error) {
      throw new Error(`Failed to sync liked songs: ${error.message}`)
    }

    console.log(`✅ Synced ${tracks.length} liked songs`)
    
    return {
      success: true,
      tracksSynced: tracks.length,
      total: data.total,
      hasMore: data.next !== null,
      data: upsertedData
    }
  } catch (error) {
    console.error('❌ Error syncing liked songs:', error)
    throw error
  }
}

// Sync recently played tracks
export async function syncRecentlyPlayed(supabaseClient, limit = 50) {
  try {
    console.log(`🎵 Syncing recently played tracks (limit: ${limit})`)
    
    const { user } = await getUserSpotifyTokens(supabaseClient)
    const data = await spotifyApiCall(supabaseClient, `/me/player/recently-played?limit=${limit}`)
    
    const history = data.items.map(item => ({
      supabase_user_id: user.id,
      spotify_track_id: item.track.id,
      track: JSON.stringify(item.track),
      played_at: item.played_at,
      context: item.context ? JSON.stringify(item.context) : null
    }))

    // Upsert history to database with deduplication
    const { data: upsertedData, error } = await supabaseClient
      .from('play_history')
      .upsert(history, { 
        onConflict: 'user_id,spotify_track_id,played_at',
        ignoreDuplicates: false 
      })
      .select()

    if (error) {
      throw new Error(`Failed to sync play history: ${error.message}`)
    }

    console.log(`✅ Synced ${history.length} recently played tracks`)
    
    return {
      success: true,
      tracksSynced: history.length,
      data: upsertedData
    }
  } catch (error) {
    console.error('❌ Error syncing recently played:', error)
    throw error
  }
}

// Sync user playlists
export async function syncPlaylists(supabaseClient) {
  try {
    console.log('🎵 Syncing user playlists')
    
    const { user } = await getUserSpotifyTokens(supabaseClient)
    const data = await spotifyApiCall(supabaseClient, '/me/playlists')
    
    const playlists = data.items.map(playlist => ({
      supabase_user_id: user.id,
      spotify_playlist_id: playlist.id,
      name: playlist.name,
      description: playlist.description || null,
      public: playlist.public,
      collaborative: playlist.collaborative,
      tracks_total: playlist.tracks.total,
      external_url: playlist.external_urls.spotify,
      images: JSON.stringify(playlist.images),
      snapshot_id: playlist.snapshot_id
    }))

    // Create playlists table if it doesn't exist
    await supabaseClient.rpc('create_playlists_table_if_not_exists')

    // Upsert playlists to database
    const { data: upsertedData, error } = await supabaseClient
      .from('playlists')
      .upsert(playlists, { 
        onConflict: 'supabase_user_id,spotify_playlist_id',
        ignoreDuplicates: false 
      })
      .select()

    if (error) {
      throw new Error(`Failed to sync playlists: ${error.message}`)
    }

    console.log(`✅ Synced ${playlists.length} playlists`)
    
    return {
      success: true,
      playlistsSynced: playlists.length,
      data: upsertedData
    }
  } catch (error) {
    console.error('❌ Error syncing playlists:', error)
    throw error
  }
}

// Get liked songs from database
export async function getLikedSongs(supabaseClient, limit = 50, offset = 0) {
  try {
    const { data: { user } } = await supabaseClient.auth.getUser()
    
    if (!user) {
      throw new Error('User not authenticated')
    }

    const { data, error } = await supabaseClient
      .from('liked_songs')
      .select('*')
      .eq('supabase_user_id', user.id)
      .order('added_at', { ascending: false })
      .range(offset, offset + limit - 1)

    if (error) {
      throw new Error(`Failed to get liked songs: ${error.message}`)
    }

    // Parse JSON fields
    const parsedData = data.map(track => ({
      ...track,
      artists: JSON.parse(track.artists),
      album: JSON.parse(track.album)
    }))

    return {
      success: true,
      data: parsedData
    }
  } catch (error) {
    console.error('❌ Error getting liked songs:', error)
    throw error
  }
}

// Get play history from database
export async function getPlayHistory(supabaseClient, limit = 50, offset = 0) {
  try {
    const { data: { user } } = await supabaseClient.auth.getUser()
    
    if (!user) {
      throw new Error('User not authenticated')
    }

    const { data, error } = await supabaseClient
      .from('play_history')
      .select('*')
      .eq('supabase_user_id', user.id)
      .order('played_at', { ascending: false })
      .range(offset, offset + limit - 1)

    if (error) {
      throw new Error(`Failed to get play history: ${error.message}`)
    }

    // Parse JSON fields
    const parsedData = data.map(item => ({
      ...item,
      track: JSON.parse(item.track),
      context: item.context ? JSON.parse(item.context) : null
    }))

    return {
      success: true,
      data: parsedData
    }
  } catch (error) {
    console.error('❌ Error getting play history:', error)
    throw error
  }
}

// Get user playlists from database
export async function getPlaylists(supabaseClient) {
  try {
    const { data: { user } } = await supabaseClient.auth.getUser()
    
    if (!user) {
      throw new Error('User not authenticated')
    }

    const { data, error } = await supabaseClient
      .from('playlists')
      .select('*')
      .eq('supabase_user_id', user.id)
      .order('name', { ascending: true })

    if (error) {
      throw new Error(`Failed to get playlists: ${error.message}`)
    }

    // Parse JSON fields
    const parsedData = data.map(playlist => ({
      ...playlist,
      images: JSON.parse(playlist.images)
    }))

    return {
      success: true,
      data: parsedData
    }
  } catch (error) {
    console.error('❌ Error getting playlists:', error)
    throw error
  }
}
