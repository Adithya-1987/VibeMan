import { useState, useCallback, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

const API_BASE = '/api/spotify';

export const useSpotifyAPI = () => {
  const { session } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [connected, setConnected] = useState(false);
  const [playlists, setPlaylists] = useState([]);
  const [recent, setRecent] = useState([]);
  const [top, setTop] = useState([]);
  const [liked, setLiked] = useState([]);

  // Check if user is connected to Spotify
  useEffect(() => {
    const checkConnection = async () => {
      if (session?.user) {
        try {
          const response = await fetch(`${API_BASE}/me`);
          setConnected(response.ok);
        } catch (err) {
          setConnected(false);
        }
      } else {
        setConnected(false);
      }
    };

    checkConnection();
  }, [session]);

  const fetchWithAuth = useCallback(async (endpoint, options = {}) => {
    if (!session) {
      throw new Error('Not authenticated');
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API_BASE}${endpoint}`, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error?.message || 'API request failed');
      }

      return await response.json();
    } catch (err) {
      console.error(`API Error (${endpoint}):`, err);
      setError(err.message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [session]);
  // User endpoints
  const getCurrentUserProfile = useCallback(() => 
    fetchWithAuth('/me'), 
  [fetchWithAuth]);

  // Playlist endpoints
  const getPlaylists = useCallback((limit = 50, offset = 0) => 
    fetchWithAuth(`/playlists?limit=${limit}&offset=${offset}`)
      .then(data => {
        setPlaylists(data.items || []);
        return data;
      }),
  [fetchWithAuth]);

  const getPlaylist = useCallback((playlistId) => 
    fetchWithAuth(`/playlists?id=${playlistId}`),
  [fetchWithAuth]);

  const getPlaylistTracks = useCallback((playlistId, limit = 50, offset = 0) => 
    fetchWithAuth(`/playlists?id=${playlistId}&limit=${limit}&offset=${offset}`),
  [fetchWithAuth]);

  // Track endpoints
  const getTrack = useCallback((trackId) => 
    fetchWithAuth(`/tracks?id=${trackId}`),
  [fetchWithAuth]);

  const getSavedTracks = useCallback((limit = 50, offset = 0) => 
    fetchWithAuth(`/tracks?limit=${limit}&offset=${offset}`)
      .then(data => {
        setLiked(data.items || []);
        return data;
      }),
  [fetchWithAuth]);

  const saveTracks = useCallback((trackIds) => 
    fetchWithAuth('/tracks', {
      method: 'POST',
      body: JSON.stringify({ trackIds })
    }),
  [fetchWithAuth]);

  const removeSavedTracks = useCallback((trackIds) => 
    fetchWithAuth('/tracks', {
      method: 'DELETE',
      body: JSON.stringify({ trackIds })
    }),
  [fetchWithAuth]);

  const checkSavedTracks = useCallback((trackIds) => 
    fetchWithAuth(`/tracks?ids=${Array.isArray(trackIds) ? trackIds.join(',') : trackIds}`),
  [fetchWithAuth]);

  // Player endpoints
  const getDevices = useCallback(() => 
    fetchWithAuth('/player'),
  [fetchWithAuth]);

  const startPlayback = useCallback(({ deviceId, uris, contextUri, offset, positionMs }) => 
    fetchWithAuth('/player', {
      method: 'POST',
      body: JSON.stringify({
        action: 'play',
        deviceId,
        uris,
        contextUri,
        offset,
        positionMs
      })
    }),
  [fetchWithAuth]);

  const pausePlayback = useCallback((deviceId) => 
    fetchWithAuth('/player', {
      method: 'POST',
      body: JSON.stringify({ action: 'pause', deviceId })
    }),
  [fetchWithAuth]);

  const skipToNext = useCallback((deviceId) => 
    fetchWithAuth('/player', {
      method: 'POST',
      body: JSON.stringify({ action: 'next', deviceId })
    }),
  [fetchWithAuth]);

  const skipToPrevious = useCallback((deviceId) => 
    fetchWithAuth('/player', {
      method: 'POST',
      body: JSON.stringify({ action: 'previous', deviceId })
    }),
  [fetchWithAuth]);

  const setShuffle = useCallback((state, deviceId) => 
    fetchWithAuth('/player', {
      method: 'POST',
      body: JSON.stringify({ action: 'shuffle', state, deviceId })
    }),
  [fetchWithAuth]);

  const setRepeat = useCallback((state, deviceId) => 
    fetchWithAuth('/player', {
      method: 'POST',
      body: JSON.stringify({ action: 'repeat', state, deviceId })
    }),
  [fetchWithAuth]);

  const transferPlayback = useCallback((deviceId) => 
    fetchWithAuth('/player', {
      method: 'POST',
      body: JSON.stringify({ action: 'transfer', deviceId })
    }),
  [fetchWithAuth]);

  // Search endpoints
  const search = useCallback((query, types = ['track', 'album', 'artist', 'playlist'], limit = 20) => {
    const typeParam = Array.isArray(types) ? types.join(',') : types;
    return fetchWithAuth(`/search?q=${encodeURIComponent(query)}&type=${typeParam}&limit=${limit}`);
  }, [fetchWithAuth]);

  // Auth endpoints
  const connectSpotify = useCallback(() => {
    window.location.href = `${API_BASE}/auth/authorize`;
  }, []);

  // Initialize data on mount if connected
  useEffect(() => {
    if (connected) {
      getPlaylists();
      getSavedTracks();
    }
  }, [connected, getPlaylists, getSavedTracks]);

  return {
    // State
    isLoading,
    error,
    connected,
    playlists,
    recent,
    top,
    liked,
    
    // Auth methods
    connectSpotify,
    
    // User methods
    getCurrentUserProfile,
    
    // Playlist methods
    getPlaylists,
    getPlaylist,
    getPlaylistTracks,
    
    // Track methods
    getTrack,
    getSavedTracks,
    saveTracks,
    removeSavedTracks,
    checkSavedTracks,
    
    // Player methods
    getDevices,
    startPlayback,
    pausePlayback,
    skipToNext,
    skipToPrevious,
    setShuffle,
    setRepeat,
    transferPlayback,
    
    // Search methods
    search
  };
};
