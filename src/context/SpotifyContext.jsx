import { createContext, useContext, useEffect, useState, useRef, useCallback } from 'react';
import { spotifyService } from '../services/spotify';
import { useAuth } from './AuthContext';

const SpotifyContext = createContext();

export const useSpotify = () => {
  return useContext(SpotifyContext);
};

export const SpotifyProvider = ({ children }) => {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [player, setPlayer] = useState(null);
  const [deviceId, setDeviceId] = useState(null);
  const [isActive, setIsActive] = useState(false);
  const [currentTrack, setCurrentTrack] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(50);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState('off');
  const [progressMs, setProgressMs] = useState(0);
  const [durationMs, setDurationMs] = useState(0);
  const [devices, setDevices] = useState([]);
  const [activeDevice, setActiveDevice] = useState(null);
  const [error, setError] = useState(null);
  const [playbackState, setPlaybackState] = useState(null);
  
  const progressInterval = useRef(null);
  const playerCheckInterval = useRef(null);

  // Check if user is authenticated with Spotify
  const checkAuthStatus = useCallback(async () => {
    try {
      const tokens = await spotifyService.getCurrentTokens();
      const isAuth = !!tokens && !spotifyService.isTokenExpired(tokens.expires_at);
      setIsAuthenticated(isAuth);
      return isAuth;
    } catch (err) {
      console.error('Error checking auth status:', err);
      setIsAuthenticated(false);
      return false;
    }
  }, []);

  // Initialize the Spotify Web Playback SDK
  const initializePlayer = useCallback(() => {
    if (window.Spotify) {
      const player = new window.Spotify.Player({
        name: 'VibeMan Web Player',
        getOAuthToken: async (cb) => {
          try {
            const token = await spotifyService.getValidAccessToken();
            cb(token);
          } catch (err) {
            console.error('Error getting access token:', err);
          }
        },
        volume: volume / 100
      });

      // Error handling
      player.addListener('initialization_error', ({ message }) => {
        console.error('Initialization Error:', message);
        setError(`Initialization Error: ${message}`);
      });
      
      player.addListener('authentication_error', ({ message }) => {
        console.error('Authentication Error:', message);
        setError(`Authentication Error: ${message}`);
        setIsAuthenticated(false);
      });
      
      player.addListener('account_error', ({ message }) => {
        console.error('Account Error:', message);
        setError(`Account Error: ${message}`);
      });
      
      player.addListener('playback_error', ({ message }) => {
        console.error('Playback Error:', message);
        setError(`Playback Error: ${message}`);
      });

      // Playback status updates
      player.addListener('player_state_changed', (state) => {
        if (!state) return;
        
        setPlaybackState(state);
        setCurrentTrack(state.track_window.current_track);
        setIsPlaying(!state.paused);
        setProgressMs(state.position);
        setDurationMs(state.duration);
        setShuffle(state.shuffle);
        setRepeat(state.repeat_mode);
      });

      // Ready
      player.addListener('ready', ({ device_id }) => {
        console.log('Spotify Player is ready with Device ID', device_id);
        setDeviceId(device_id);
        setIsActive(true);
        setError(null);
        
        // Transfer playback to this device
        transferPlayback(device_id, true).catch(console.error);
      });

      // Not Ready
      player.addListener('not_ready', ({ device_id }) => {
        console.log('Device ID is not ready for playback', device_id);
        setIsActive(false);
      });

      // Connect to the player
      player.connect().then(success => {
        if (success) {
          console.log('Connected to Spotify Player');
        }
      });

      setPlayer(player);

      // Cleanup on unmount
      return () => {
        if (player) {
          player.disconnect();
        }
      };
    } else {
      console.error('Spotify Web Playback SDK not loaded');
      setError('Spotify Web Playback SDK not loaded. Please refresh the page.');
    }
  }, [volume]);

  // Load Spotify Web Playback SDK
  const loadSpotifySDK = useCallback(() => {
    if (window.Spotify) {
      initializePlayer();
      return;
    }

    window.onSpotifyWebPlaybackSDKReady = initializePlayer;

    const script = document.createElement('script');
    script.src = 'https://sdk.scdn.co/spotify-player.js';
    script.async = true;
    document.body.appendChild(script);

    return () => {
      document.body.removeChild(script);
    };
  }, [initializePlayer]);

  // Initialize Spotify connection when user is authenticated
  useEffect(() => {
    if (!user) return;

    const init = async () => {
      setIsLoading(true);
      try {
        const isAuth = await checkAuthStatus();
        if (isAuth) {
          loadSpotifySDK();
          await fetchDevices();
        }
      } catch (err) {
        console.error('Error initializing Spotify:', err);
        setError('Failed to initialize Spotify. Please try again.');
      } finally {
        setIsLoading(false);
      }
    };

    init();

    // Cleanup
    return () => {
      if (player) {
        player.disconnect();
      }
      if (progressInterval.current) {
        clearInterval(progressInterval.current);
      }
      if (playerCheckInterval.current) {
        clearInterval(playerCheckInterval.current);
      }
    };
  }, [user, checkAuthStatus, loadSpotifySDK]);

  // Update progress bar
  useEffect(() => {
    if (isPlaying) {
      progressInterval.current = setInterval(() => {
        setProgressMs(prev => {
          if (prev >= durationMs) {
            clearInterval(progressInterval.current);
            return 0;
          }
          return prev + 1000;
        });
      }, 1000);
    } else if (progressInterval.current) {
      clearInterval(progressInterval.current);
    }

    return () => {
      if (progressInterval.current) {
        clearInterval(progressInterval.current);
      }
    };
  }, [isPlaying, durationMs]);

  // Fetch available devices
  const fetchDevices = async () => {
    try {
      const devices = await spotifyService.getAvailableDevices();
      setDevices(devices);
      const active = devices.find(device => device.is_active);
      setActiveDevice(active || null);
      return devices;
    } catch (err) {
      console.error('Error fetching devices:', err);
      setError('Failed to fetch devices');
      throw err;
    }
  };

  // Transfer playback to a specific device
  const transferPlayback = async (deviceId, play = false) => {
    try {
      await spotifyService.transferPlayback(deviceId, play);
      await fetchDevices();
    } catch (err) {
      console.error('Error transferring playback:', err);
      setError('Failed to transfer playback');
      throw err;
    }
  };

  // Toggle play/pause
  const togglePlay = async () => {
    if (!player) return;

    try {
      if (isPlaying) {
        await player.pause();
      } else {
        await player.resume();
      }
      setIsPlaying(!isPlaying);
    } catch (err) {
      console.error('Error toggling play/pause:', err);
      setError('Failed to toggle play/pause');
    }
  };

  // Skip to next track
  const nextTrack = async () => {
    if (!player) return;

    try {
      await player.nextTrack();
      // The player_state_changed event will update the current track
    } catch (err) {
      console.error('Error skipping to next track:', err);
      setError('Failed to skip to next track');
    }
  };

  // Skip to previous track
  const previousTrack = async () => {
    if (!player) return;

    try {
      await player.previousTrack();
      // The player_state_changed event will update the current track
    } catch (err) {
      console.error('Error skipping to previous track:', err);
      setError('Failed to skip to previous track');
    }
  };

  // Seek to position in track
  const seek = async (positionMs) => {
    if (!player) return;

    try {
      await player.seek(positionMs);
      setProgressMs(positionMs);
    } catch (err) {
      console.error('Error seeking:', err);
      setError('Failed to seek');
    }
  };

  // Set volume (0-100)
  const setPlayerVolume = async (volume) => {
    if (!player) return;

    try {
      const volumeValue = Math.min(100, Math.max(0, volume));
      await player.setVolume(volumeValue / 100);
      setVolume(volumeValue);
    } catch (err) {
      console.error('Error setting volume:', err);
      setError('Failed to set volume');
    }
  };

  // Toggle shuffle
  const toggleShuffle = async () => {
    if (!player) return;

    try {
      await player.togglePlaybackShuffle(!shuffle);
      setShuffle(!shuffle);
    } catch (err) {
      console.error('Error toggling shuffle:', err);
      setError('Failed to toggle shuffle');
    }
  };

  // Set repeat mode (off, context, track)
  const setRepeatMode = async (mode) => {
    if (!player) return;

    try {
      await player.togglePlaybackRepeat(mode);
      setRepeat(mode);
    } catch (err) {
      console.error('Error setting repeat mode:', err);
      setError('Failed to set repeat mode');
    }
  };

  // Play a specific track
  const playTrack = async (trackUri, contextUri = null) => {
    if (!player) return;

    try {
      if (contextUri) {
        // Play a track within a context (album, playlist, etc.)
        await player._options.getOAuthToken(async (token) => {
          const response = await fetch(`https://api.spotify.com/v1/me/player/play?device_id=${deviceId}`, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
              context_uri: contextUri,
              offset: { uri: trackUri },
              position_ms: 0
            })
          });

          if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error.message);
          }
        });
      } else {
        // Play a single track
        await player._options.getOAuthToken(async (token) => {
          const response = await fetch(`https://api.spotify.com/v1/me/player/play?device_id=${deviceId}`, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
              uris: [trackUri],
              offset: { uri: trackUri },
              position_ms: 0
            })
          });

          if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error.message);
          }
        });
      }
    } catch (err) {
      console.error('Error playing track:', err);
      setError('Failed to play track');
      throw err;
    }
  };

  // Play a context (album, playlist, etc.)
  const playContext = async (contextUri, offset = 0) => {
    if (!player) return;

    try {
      await player._options.getOAuthToken(async (token) => {
        const response = await fetch(`https://api.spotify.com/v1/me/player/play?device_id=${deviceId}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            context_uri: contextUri,
            offset: { position: offset },
            position_ms: 0
          })
        });

        if (!response.ok) {
          const error = await response.json();
          throw new Error(error.error.message);
        }
      });
    } catch (err) {
      console.error('Error playing context:', err);
      setError('Failed to play context');
      throw err;
    }
  };

  // Connect to Spotify
  const connect = async () => {
    try {
      window.location.href = spotifyService.getAuthUrl();
    } catch (err) {
      console.error('Error connecting to Spotify:', err);
      setError('Failed to connect to Spotify');
      throw err;
    }
  };

  // Disconnect from Spotify
  const disconnect = async () => {
    try {
      if (player) {
        player.disconnect();
      }
      setIsAuthenticated(false);
      setPlayer(null);
      setDeviceId(null);
      setIsActive(false);
      setCurrentTrack(null);
      setIsPlaying(false);
      setError(null);
    } catch (err) {
      console.error('Error disconnecting from Spotify:', err);
      setError('Failed to disconnect from Spotify');
      throw err;
    }
  };

  // Value to be provided by the context
  const value = {
    // State
    isLoading,
    isAuthenticated,
    isActive,
    currentTrack,
    isPlaying,
    volume,
    shuffle,
    repeat,
    progressMs,
    durationMs,
    devices,
    activeDevice,
    error,
    playbackState,
    
    // Methods
    connect,
    disconnect,
    togglePlay,
    nextTrack,
    previousTrack,
    seek,
    setVolume: setPlayerVolume,
    toggleShuffle,
    setRepeat: setRepeatMode,
    playTrack,
    playContext,
    transferPlayback,
    fetchDevices,
    checkAuthStatus
  };

  return (
    <SpotifyContext.Provider value={value}>
      {children}
    </SpotifyContext.Provider>
  );
};
