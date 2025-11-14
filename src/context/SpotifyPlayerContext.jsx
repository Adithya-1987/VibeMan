import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useSpotifyAPI } from '../hooks/useSpotifyAPI'
import { supabase } from '../lib/supabaseClient'

const Ctx = createContext(null)

const loadSDK = () => new Promise((resolve) => {
  if (window.Spotify) return resolve()
  const script = document.createElement('script')
  script.src = 'https://sdk.scdn.co/spotify-player.js'
  script.async = true
  document.body.appendChild(script)
  window.onSpotifyWebPlaybackSDKReady = () => resolve()
})

export const SpotifyPlayerProvider = ({ children }) => {
  const { connected } = useSpotifyAPI()
  const playerRef = useRef(null)
  const [deviceId, setDeviceId] = useState(null)
  const [ready, setReady] = useState(false)
  const [state, setState] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false

    const init = async () => {
      if (!connected) return
      try {
        await loadSDK()
        if (cancelled) return
        if (playerRef.current) return

        const getToken = async (cb) => {
          try {
            const { data } = await supabase.auth.getSession()
            const t = data?.session?.provider_token || data?.session?.providerAccessToken
            if (t) cb(t)
          } catch (_) {
            setError(new Error('Failed to get access token'))
          }
        }

        const player = new window.Spotify.Player({
          name: 'VibeMan Player',
          getOAuthToken: getToken,
          volume: 0.5
        })

        player.addListener('ready', ({ device_id }) => {
          setDeviceId(device_id)
          setReady(true)
          // Transfer playback to this device
          withToken(async (token) => {
            await fetch('https://api.spotify.com/v1/me/player', {
              method: 'PUT',
              headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
              body: JSON.stringify({ device_ids: [device_id] })
            })
          })
        })

        player.addListener('not_ready', () => setReady(false))
        player.addListener('player_state_changed', (s) => setState(s))
        player.addListener('initialization_error', ({ message }) => setError(new Error(message)))
        player.addListener('authentication_error', ({ message }) => setError(new Error(message)))
        player.addListener('account_error', ({ message }) => setError(new Error(message)))

        await player.connect()
        playerRef.current = player
      } catch (e) {
        setError(e)
      }
    }

    init()
    return () => { cancelled = true }
  }, [connected])

  const withToken = async (fn) => {
    const { data } = await supabase.auth.getSession()
    const token = data?.session?.provider_token || data?.session?.providerAccessToken
    if (!token) throw new Error('Missing access token')
    return fn(token)
  }

  const playUris = async (uris) => {
    if (!deviceId) return
    return withToken(async (token) => {
      await fetch(`https://api.spotify.com/v1/me/player/play?device_id=${deviceId}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ uris })
      })
    })
  }

  const pause = async () => playerRef.current?.pause()
  const resume = async () => playerRef.current?.resume()
  const next = async () => playerRef.current?.nextTrack()
  const previous = async () => playerRef.current?.previousTrack()
  const seek = async (ms) => playerRef.current?.seek(ms)
  const setVolume = async (v) => playerRef.current?.setVolume(v)

  const value = useMemo(() => ({
    ready,
    deviceId,
    state,
    error,
    playUris,
    pause,
    resume,
    next,
    previous,
    seek,
    setVolume
  }), [ready, deviceId, state, error])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export const useSpotifyPlayer = () => useContext(Ctx)
