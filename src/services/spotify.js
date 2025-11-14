import { createClient } from '@supabase/supabase-js';
import SpotifyWebApi from 'spotify-web-api-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

class SpotifyService {
  constructor() {
    this.spotifyApi = new SpotifyWebApi();
    this.tokenRefreshTimeout = null;
  }

  // Initialize Spotify API with access token
  initialize(accessToken) {
    if (accessToken) {
      this.spotifyApi.setAccessToken(accessToken);
    }
  }

  // Get the Spotify authorization URL
  getAuthUrl() {
    const authEndpoint = import.meta.env.VITE_SPOTIFY_AUTH_ENDPOINT;
    const clientId = import.meta.env.VITE_SPOTIFY_CLIENT_ID;
    const redirectUri = import.meta.env.VITE_SPOTIFY_REDIRECT_URI;
    const scopes = import.meta.env.VITE_SPOTIFY_SCOPES;
    
    return `${authEndpoint}?client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}&scope=${encodeURIComponent(scopes)}&response_type=code&show_dialog=true`;
  }

  // Exchange authorization code for access token
  async getToken(code) {
    try {
      const response = await fetch(import.meta.env.VITE_SPOTIFY_TOKEN_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Authorization': 'Basic ' + btoa(
            `${import.meta.env.VITE_SPOTIFY_CLIENT_ID}:${import.meta.env.VITE_SPOTIFY_CLIENT_SECRET}`
          )
        },
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          code,
          redirect_uri: import.meta.env.VITE_SPOTIFY_REDIRECT_URI
        })
      });

      if (!response.ok) {
        throw new Error('Failed to get access token');
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error getting Spotify token:', error);
      throw error;
    }
  }

  // Refresh access token
  async refreshToken(refreshToken) {
    try {
      const response = await fetch(import.meta.env.VITE_SPOTIFY_TOKEN_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Authorization': 'Basic ' + btoa(
            `${import.meta.env.VITE_SPOTIFY_CLIENT_ID}:${import.meta.env.VITE_SPOTIFY_CLIENT_SECRET}`
          )
        },
        body: new URLSearchParams({
          grant_type: 'refresh_token',
          refresh_token: refreshToken
        })
      });

      if (!response.ok) {
        throw new Error('Failed to refresh token');
      }

      return await response.json();
    } catch (error) {
      console.error('Error refreshing token:', error);
      throw error;
    }
  }

  // Save tokens to Supabase
  async saveTokens({ access_token, refresh_token, expires_in }) {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const expiresAt = new Date();
      expiresAt.setSeconds(expiresAt.getSeconds() + expires_in);

      const { data, error } = await supabase
        .from('spotify_tokens')
        .upsert({
          user_id: user.id,
          access_token,
          refresh_token,
          expires_at: expiresAt.toISOString(),
          updated_at: new Date().toISOString()
        }, {
          onConflict: 'user_id'
        });

      if (error) throw error;

      // Update user profile with Spotify connection status
      await supabase
        .from('user_profiles')
        .update({ spotify_connected: true })
        .eq('id', user.id);

      // Schedule token refresh
      this.scheduleTokenRefresh(expires_in * 1000 - 60000); // Refresh 1 minute before expiry

      return data;
    } catch (error) {
      console.error('Error saving tokens:', error);
      throw error;
    }
  }

  // Schedule token refresh
  scheduleTokenRefresh(delay) {
    if (this.tokenRefreshTimeout) {
      clearTimeout(this.tokenRefreshTimeout);
    }

    this.tokenRefreshTimeout = setTimeout(async () => {
      try {
        const tokens = await this.getCurrentTokens();
        if (tokens?.refresh_token) {
          const newTokens = await this.refreshToken(tokens.refresh_token);
          await this.saveTokens({
            access_token: newTokens.access_token,
            refresh_token: newTokens.refresh_token || tokens.refresh_token,
            expires_in: newTokens.expires_in
          });
          this.initialize(newTokens.access_token);
        }
      } catch (error) {
        console.error('Error in token refresh:', error);
      }
    }, delay);
  }

  // Get current user's tokens
  async getCurrentTokens() {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return null;

      const { data, error } = await supabase
        .from('spotify_tokens')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error getting tokens:', error);
      return null;
    }
  }

  // Check if token is expired
  isTokenExpired(expiresAt) {
    if (!expiresAt) return true;
    return new Date() >= new Date(expiresAt);
  }

  // Get a valid access token
  async getValidAccessToken() {
    const tokens = await this.getCurrentTokens();
    if (!tokens) return null;

    if (this.isTokenExpired(tokens.expires_at)) {
      const newTokens = await this.refreshToken(tokens.refresh_token);
      await this.saveTokens({
        access_token: newTokens.access_token,
        refresh_token: newTokens.refresh_token || tokens.refresh_token,
        expires_in: newTokens.expires_in
      });
      this.initialize(newTokens.access_token);
      return newTokens.access_token;
    }

    this.initialize(tokens.access_token);
    return tokens.access_token;
  }

  // Get current user's Spotify profile
  async getMyProfile() {
    try {
      await this.getValidAccessToken();
      return await this.spotifyApi.getMe();
    } catch (error) {
      console.error('Error getting Spotify profile:', error);
      throw error;
    }
  }

  // Get user's playlists
  async getMyPlaylists(limit = 50, offset = 0) {
    try {
      await this.getValidAccessToken();
      return await this.spotifyApi.getUserPlaylists({ limit, offset });
    } catch (error) {
      console.error('Error getting playlists:', error);
      throw error;
    }
  }

  // Get user's liked tracks
  async getMyLikedTracks(limit = 50, offset = 0) {
    try {
      await this.getValidAccessToken();
      return await this.spotifyApi.getMySavedTracks({ limit, offset });
    } catch (error) {
      console.error('Error getting liked tracks:', error);
      throw error;
    }
  }

  // Get user's recently played tracks
  async getMyRecentlyPlayed(limit = 50) {
    try {
      await this.getValidAccessToken();
      return await this.spotifyApi.getMyRecentlyPlayedTracks({ limit });
    } catch (error) {
      console.error('Error getting recently played tracks:', error);
      throw error;
    }
  }

  // Search for tracks, albums, artists
  async search(query, types = ['track', 'album', 'artist'], limit = 20) {
    try {
      await this.getValidAccessToken();
      return await this.spotifyApi.search(query, types, { limit });
    } catch (error) {
      console.error('Error searching:', error);
      throw error;
    }
  }

  // Play a track
  async playTrack(trackUri, deviceId) {
    try {
      await this.getValidAccessToken();
      return await this.spotifyApi.play({
        uris: [trackUri],
        device_id: deviceId
      });
    } catch (error) {
      console.error('Error playing track:', error);
      throw error;
    }
  }

  // Pause playback
  async pausePlayback(deviceId) {
    try {
      await this.getValidAccessToken();
      return await this.spotifyApi.pause({ device_id: deviceId });
    } catch (error) {
      console.error('Error pausing playback:', error);
      throw error;
    }
  }

  // Skip to next track
  async nextTrack(deviceId) {
    try {
      await this.getValidAccessToken();
      return await this.spotifyApi.skipToNext({ device_id: deviceId });
    } catch (error) {
      console.error('Error skipping to next track:', error);
      throw error;
    }
  }

  // Skip to previous track
  async previousTrack(deviceId) {
    try {
      await this.getValidAccessToken();
      return await this.spotifyApi.skipToPrevious({ device_id: deviceId });
    } catch (error) {
      console.error('Error skipping to previous track:', error);
      throw error;
    }
  }

  // Get current playback state
  async getPlaybackState() {
    try {
      await this.getValidAccessToken();
      return await this.spotifyApi.getMyCurrentPlaybackState();
    } catch (error) {
      console.error('Error getting playback state:', error);
      throw error;
    }
  }

  // Get available devices
  async getAvailableDevices() {
    try {
      await this.getValidAccessToken();
      const { devices } = await this.spotifyApi.getMyDevices();
      return devices;
    } catch (error) {
      console.error('Error getting devices:', error);
      throw error;
    }
  }

  // Transfer playback to a specific device
  async transferPlayback(deviceId, play = false) {
    try {
      await this.getValidAccessToken();
      return await this.spotifyApi.transferMyPlayback([deviceId], { play });
    } catch (error) {
      console.error('Error transferring playback:', error);
      throw error;
    }
  }

  // Toggle shuffle
  async toggleShuffle(state, deviceId) {
    try {
      await this.getValidAccessToken();
      return await this.spotifyApi.setShuffle(state, { device_id: deviceId });
    } catch (error) {
      console.error('Error toggling shuffle:', error);
      throw error;
    }
  }

  // Set repeat mode
  async setRepeatMode(state, deviceId) {
    try {
      await this.getValidAccessToken();
      return await this.spotifyApi.setRepeat(state, { device_id: deviceId });
    } catch (error) {
      console.error('Error setting repeat mode:', error);
      throw error;
    }
  }

  // Get track details
  async getTrack(trackId) {
    try {
      await this.getValidAccessToken();
      return await this.spotifyApi.getTrack(trackId);
    } catch (error) {
      console.error('Error getting track:', error);
      throw error;
    }
  }

  // Get album details
  async getAlbum(albumId) {
    try {
      await this.getValidAccessToken();
      return await this.spotifyApi.getAlbum(albumId);
    } catch (error) {
      console.error('Error getting album:', error);
      throw error;
    }
  }

  // Get artist details
  async getArtist(artistId) {
    try {
      await this.getValidAccessToken();
      return await this.spotifyApi.getArtist(artistId);
    } catch (error) {
      console.error('Error getting artist:', error);
      throw error;
    }
  }

  // Get artist's top tracks
  async getArtistTopTracks(artistId, country = 'US') {
    try {
      await this.getValidAccessToken();
      return await this.spotifyApi.getArtistTopTracks(artistId, country);
    } catch (error) {
      console.error('Error getting artist top tracks:', error);
      throw error;
    }
  }

  // Get artist's albums
  async getArtistAlbums(artistId, limit = 20, offset = 0) {
    try {
      await this.getValidAccessToken();
      return await this.spotifyApi.getArtistAlbums(artistId, { limit, offset });
    } catch (error) {
      console.error('Error getting artist albums:', error);
      throw error;
    }
  }

  // Get album tracks
  async getAlbumTracks(albumId, limit = 50, offset = 0) {
    try {
      await this.getValidAccessToken();
      return await this.spotifyApi.getAlbumTracks(albumId, { limit, offset });
    } catch (error) {
      console.error('Error getting album tracks:', error);
      throw error;
    }
  }

  // Get playlist tracks
  async getPlaylistTracks(playlistId, limit = 50, offset = 0) {
    try {
      await this.getValidAccessToken();
      return await this.spotifyApi.getPlaylistTracks(playlistId, { limit, offset });
    } catch (error) {
      console.error('Error getting playlist tracks:', error);
      throw error;
    }
  }

  // Save tracks to user's library
  async saveTracks(trackIds) {
    try {
      await this.getValidAccessToken();
      return await this.spotifyApi.addToMySavedTracks(trackIds);
    } catch (error) {
      console.error('Error saving tracks:', error);
      throw error;
    }
  }

  // Remove tracks from user's library
  async removeSavedTracks(trackIds) {
    try {
      await this.getValidAccessToken();
      return await this.spotifyApi.removeFromMySavedTracks(trackIds);
    } catch (error) {
      console.error('Error removing saved tracks:', error);
      throw error;
    }
  }

  // Check if tracks are saved
  async checkSavedTracks(trackIds) {
    try {
      await this.getValidAccessToken();
      return await this.spotifyApi.containsMySavedTracks(trackIds);
    } catch (error) {
      console.error('Error checking saved tracks:', error);
      throw error;
    }
  }

  // Get recommendations
  async getRecommendations(options) {
    try {
      await this.getValidAccessToken();
      return await this.spotifyApi.getRecommendations(options);
    } catch (error) {
      console.error('Error getting recommendations:', error);
      throw error;
    }
  }
}

export const spotifyService = new SpotifyService();
