import { supabase } from './supabaseClient';

const SPOTIFY_API_BASE = 'https://api.spotify.com/v1';

// Get user's Spotify access token
const getAccessToken = async (userId) => {
  const { data, error } = await supabase
    .from('spotify_tokens')
    .select('*')
    .eq('user_id', userId)
    .single();

  if (error || !data) {
    throw new Error('No Spotify token found');
  }

  // Check if token is expired
  const isExpired = new Date() >= new Date(data.expires_at);
  
  if (isExpired) {
    return refreshAccessToken(data.refresh_token, userId);
  }

  return data.access_token;
};

// Refresh Spotify access token
const refreshAccessToken = async (refreshToken, userId) => {
  const response = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'Authorization': `Basic ${btoa(`${import.meta.env.VITE_SPOTIFY_CLIENT_ID}:${import.meta.env.VITE_SPOTIFY_CLIENT_SECRET}`)}`
    },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: refreshToken
    })
  });

  if (!response.ok) {
    throw new Error('Failed to refresh access token');
  }

  const data = await response.json();
  const expiresAt = new Date();
  expiresAt.setSeconds(expiresAt.getSeconds() + data.expires_in);

  // Update the token in the database
  const { error } = await supabase
    .from('spotify_tokens')
    .upsert({
      user_id: userId,
      access_token: data.access_token,
      refresh_token: data.refresh_token || refreshToken,
      expires_at: expiresAt.toISOString(),
      updated_at: new Date().toISOString()
    }, {
      onConflict: 'user_id'
    });

  if (error) {
    throw new Error('Failed to update Spotify token');
  }

  return data.access_token;
};

// Make authenticated request to Spotify API
export const spotifyRequest = async (userId, endpoint, options = {}) => {
  try {
    const accessToken = await getAccessToken(userId);
    
    const response = await fetch(`${SPOTIFY_API_BASE}${endpoint}`, {
      ...options,
      headers: {
        ...options.headers,
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || 'Spotify API request failed');
    }

    return await response.json();
  } catch (error) {
    console.error('Spotify API error:', error);
    throw error;
  }
};

// Get user's Spotify profile
export const getUserProfile = async (userId) => {
  return spotifyRequest(userId, '/me');
};

// Get user's playlists
export const getUserPlaylists = async (userId, limit = 50, offset = 0) => {
  return spotifyRequest(userId, `/me/playlists?limit=${limit}&offset=${offset}`);
};

// Get user's top tracks
export const getUserTopTracks = async (userId, timeRange = 'medium_term', limit = 20, offset = 0) => {
  return spotifyRequest(userId, `/me/top/tracks?time_range=${timeRange}&limit=${limit}&offset=${offset}`);
};

// Get user's recently played tracks
export const getRecentlyPlayed = async (userId, limit = 20) => {
  return spotifyRequest(userId, `/me/player/recently-played?limit=${limit}`);
};

// Get user's saved tracks
export const getSavedTracks = async (userId, limit = 20, offset = 0) => {
  return spotifyRequest(userId, `/me/tracks?limit=${limit}&offset=${offset}`);
};

// Search for tracks, albums, artists, or playlists
export const search = async (userId, query, types = ['track', 'album', 'artist', 'playlist'], limit = 20) => {
  const typeParam = types.join(',');
  return spotifyRequest(userId, `/search?q=${encodeURIComponent(query)}&type=${typeParam}&limit=${limit}`);
};

// Get track details
export const getTrack = async (userId, trackId) => {
  return spotifyRequest(userId, `/tracks/${trackId}`);
};

// Get album details
export const getAlbum = async (userId, albumId) => {
  return spotifyRequest(userId, `/albums/${albumId}`);
};

// Get artist details
export const getArtist = async (userId, artistId) => {
  return spotifyRequest(userId, `/artists/${artistId}`);
};

// Get artist's top tracks
export const getArtistTopTracks = async (userId, artistId, market = 'US') => {
  return spotifyRequest(userId, `/artists/${artistId}/top-tracks?market=${market}`);
};

// Get artist's albums
export const getArtistAlbums = async (userId, artistId, limit = 20, offset = 0) => {
  return spotifyRequest(userId, `/artists/${artistId}/albums?limit=${limit}&offset=${offset}`);
};

// Get playlist details
export const getPlaylist = async (userId, playlistId) => {
  return spotifyRequest(userId, `/playlists/${playlistId}`);
};

// Get playlist tracks
export const getPlaylistTracks = async (userId, playlistId, limit = 50, offset = 0) => {
  return spotifyRequest(userId, `/playlists/${playlistId}/tracks?limit=${limit}&offset=${offset}`);
};

// Start/resume playback
export const startPlayback = async (userId, deviceId, options = {}) => {
  return spotifyRequest(userId, `/me/player/play?device_id=${deviceId}`, {
    method: 'PUT',
    body: JSON.stringify(options)
  });
};

// Pause playback
export const pausePlayback = async (userId, deviceId) => {
  return spotifyRequest(userId, `/me/player/pause?device_id=${deviceId}`, {
    method: 'PUT'
  });
};

// Skip to next track
export const skipToNext = async (userId, deviceId) => {
  return spotifyRequest(userId, `/me/player/next?device_id=${deviceId}`, {
    method: 'POST'
  });
};

// Skip to previous track
export const skipToPrevious = async (userId, deviceId) => {
  return spotifyRequest(userId, `/me/player/previous?device_id=${deviceId}`, {
    method: 'POST'
  });
};

// Set shuffle state
export const setShuffle = async (userId, state, deviceId) => {
  return spotifyRequest(userId, `/me/player/shuffle?state=${state}${deviceId ? `&device_id=${deviceId}` : ''}`, {
    method: 'PUT'
  });
};

// Set repeat mode
export const setRepeat = async (userId, state, deviceId) => {
  return spotifyRequest(userId, `/me/player/repeat?state=${state}${deviceId ? `&device_id=${deviceId}` : ''}`, {
    method: 'PUT'
  });
};

// Get available devices
export const getDevices = async (userId) => {
  const data = await spotifyRequest(userId, '/me/player/devices');
  return data.devices;
};

// Transfer playback to a different device
export const transferPlayback = async (userId, deviceId, play = false) => {
  return spotifyRequest(userId, '/me/player', {
    method: 'PUT',
    body: JSON.stringify({
      device_ids: [deviceId],
      play
    })
  });
};

// Save tracks to user's library
export const saveTracks = async (userId, trackIds) => {
  return spotifyRequest(userId, '/me/tracks', {
    method: 'PUT',
    body: JSON.stringify({
      ids: Array.isArray(trackIds) ? trackIds : [trackIds]
    })
  });
};

// Remove tracks from user's library
export const removeSavedTracks = async (userId, trackIds) => {
  return spotifyRequest(userId, '/me/tracks', {
    method: 'DELETE',
    body: JSON.stringify({
      ids: Array.isArray(trackIds) ? trackIds : [trackIds]
    })
  });
};

// Check if tracks are saved in user's library
export const checkSavedTracks = async (userId, trackIds) => {
  const ids = Array.isArray(trackIds) ? trackIds.join(',') : trackIds;
  return spotifyRequest(userId, `/me/tracks/contains?ids=${ids}`);
};
