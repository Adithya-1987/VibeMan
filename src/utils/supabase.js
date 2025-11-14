import { supabase } from '../lib/supabaseClient'

// Best-effort persist of Spotify tokens to a users table.
// Expects a row keyed by id = auth user id. Adjust column names if needed.
export async function saveSpotifyTokens({ userId, accessToken, refreshToken, expiresIn }) {
  if (!supabase || !userId || !accessToken) return { error: new Error('Missing params or supabase not ready') }
  try {
    const expiresAt = expiresIn ? Math.floor(Date.now() / 1000) + Number(expiresIn) : null
    const payload = {
      id: userId,
      spotify_access_token: accessToken,
      spotify_refresh_token: refreshToken || null,
      spotify_expires_at: expiresAt
    }
    // Upsert allows creating the row if it doesn't exist
    const { data, error } = await supabase.from('users').upsert(payload, { onConflict: 'id' }).select().single()
    if (error) return { error }
    return { data }
  } catch (e) {
    return { error: e }
  }
}
