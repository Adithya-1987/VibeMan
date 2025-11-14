import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Missing Supabase environment variables. Check .env file.')
  console.error('Required: VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY')
}

// Debug: Clear suspicious dev tokens in development
if (import.meta.env.DEV) {
  try {
    const keys = Object.keys(localStorage)
    const suspicious = keys.filter(k => /spotify|dev|access_token|supabase/i.test(k))
    if (suspicious.length) {
      console.warn('[Auth] Found suspicious localStorage keys:', suspicious)
      // Optionally remove only recognized dev keys (do NOT remove user session keys silently)
      // localStorage.removeItem('DEV_SPOTIFY_TOKEN'); // if you know exact key
    }
  } catch (e) {
    console.warn('[Auth] localStorage detection failed', e)
  }
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: { persistSession: true, autoRefreshToken: true }
})
