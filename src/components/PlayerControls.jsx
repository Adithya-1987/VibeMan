import React from 'react';
import { useSpotifyPlayer } from '../context/SpotifyPlayerContext';
import { Play, Pause, SkipForward, SkipBack, Volume2 } from 'lucide-react';

export const PlayerControls = () => {
  const { 
    state, 
    ready, 
    playUris, 
    pause, 
    resume, 
    next, 
    previous,
    setVolume,
    seek
  } = useSpotifyPlayer();

  const isPlaying = state?.paused === false;
  const currentTrack = state?.track_window?.current_track;
  const progressMs = state?.position || 0;
  const durationMs = state?.duration || 1;
  const progressPercent = (progressMs / durationMs) * 100;

  const handlePlayPause = () => {
    if (!ready) return;
    isPlaying ? pause() : resume();
  };

  const handleSeek = (e) => {
    if (!ready) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const pos = (e.clientX - rect.left) / rect.width;
    const newPosition = Math.floor(pos * durationMs);
    seek(newPosition);
  };

  const handleVolumeChange = (e) => {
    const volume = parseFloat(e.target.value);
    setVolume(volume);
  };

  if (!ready) {
    return (
      <div className="fixed bottom-0 left-0 right-0 bg-gray-900 text-white p-4">
        <div className="max-w-screen-lg mx-auto">
          <p>Connecting to Spotify...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-gray-900 text-white">
      {/* Progress bar */}
      <div 
        className="h-1 bg-gray-700 cursor-pointer"
        onClick={handleSeek}
      >
        <div 
          className="h-full bg-green-500"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      <div className="max-w-screen-lg mx-auto p-4 flex items-center justify-between">
        {/* Track info */}
        <div className="flex items-center space-x-4 w-1/4">
          {currentTrack?.album?.images?.[0]?.url && (
            <img 
              src={currentTrack.album.images[0].url} 
              alt={currentTrack.name}
              className="w-12 h-12 rounded"
            />
          )}
          <div className="truncate">
            <p className="font-medium truncate">{currentTrack?.name || 'Not playing'}</p>
            <p className="text-sm text-gray-400 truncate">
              {currentTrack?.artists?.map(a => a.name).join(', ')}
            </p>
          </div>
        </div>

        {/* Playback controls */}
        <div className="flex flex-col items-center space-y-2">
          <div className="flex items-center space-x-4">
            <button 
              onClick={previous}
              className="p-2 text-gray-400 hover:text-white transition-colors"
              disabled={!ready}
            >
              <SkipBack size={20} />
            </button>
            
            <button
              onClick={handlePlayPause}
              className="p-2 bg-white text-black rounded-full w-10 h-10 flex items-center justify-center hover:scale-105 transition-transform"
              disabled={!ready}
            >
              {isPlaying ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" className="ml-0.5" />}
            </button>
            
            <button 
              onClick={next}
              className="p-2 text-gray-400 hover:text-white transition-colors"
              disabled={!ready}
            >
              <SkipForward size={20} />
            </button>
          </div>
          
          <div className="flex items-center space-x-2 text-xs text-gray-400">
            <span>
              {Math.floor(progressMs / 60000)}:{(progressMs % 60000 / 1000).toFixed(0).padStart(2, '0')}
            </span>
            <span>/</span>
            <span>
              {Math.floor(durationMs / 60000)}:{(durationMs % 60000 / 1000).toFixed(0).padStart(2, '0')}
            </span>
          </div>
        </div>

        {/* Volume control */}
        <div className="flex items-center space-x-2 w-1/4 justify-end">
          <Volume2 size={18} className="text-gray-400" />
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            defaultValue="0.5"
            onChange={handleVolumeChange}
            className="w-24 accent-green-500"
          />
        </div>
      </div>
    </div>
  );
};

export default PlayerControls;
