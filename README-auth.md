# VibeMan Authentication Setup

This guide explains how to set up and configure authentication for VibeMan using Supabase and Spotify OAuth.

## Required Environment Variables

Create a `.env.local` file in the project root based on `.env.example`:

```bash
# Supabase Configuration
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here

# Spotify OAuth Configuration  
VITE_SPOTIFY_CLIENT_ID=your-spotify-client-id
VITE_SPOTIFY_REDIRECT_URI=http://localhost:5173/spotify-auth-success.html
VITE_SPOTIFY_AUTH_ENDPOINT=https://accounts.spotify.com/authorize
VITE_SPOTIFY_TOKEN_ENDPOINT=https://accounts.spotify.com/api/token
VITE_SPOTIFY_API_BASE_URL=https://api.spotify.com/v1

# Spotify Scopes
VITE_SPOTIFY_SCOPES=user-read-email user-read-private user-read-recently-played user-library-read playlist-read-private user-read-playback-state user-modify-playback-state

# Supabase Redirect URL
VITE_SUPABASE_REDIRECT_URL=http://localhost:5173/auth/callback
```

## Spotify Developer Setup

1. **Create Spotify App**
   - Go to [Spotify Developer Dashboard](https://developer.spotify.com/dashboard)
   - Create a new app
   - Note your `Client ID`

2. **Configure Redirect URIs**
   Add these redirect URIs to your Spotify app settings:
   - `https://<your-supabase-project-ref>.supabase.co/auth/v1/callback`
   - `http://localhost:5173/spotify-auth-success.html`

3. **Required Scopes**
   Ensure your app requests these scopes:
   - `user-read-email`
   - `user-read-private` 
   - `user-library-read`
   - `user-read-recently-played`
   - `user-read-playback-state`
   - `user-modify-playback-state`

## Supabase Setup

1. **Create Supabase Project**
   - Go to [supabase.com](https://supabase.com)
   - Create a new project
   - Note your project URL and anon key

2. **Configure Spotify Provider**
   - In Supabase dashboard, go to Authentication > Providers
   - Enable Spotify provider
   - Add your Spotify Client ID and Client Secret
   - Set the redirect URI to: `https://<your-project-ref>.supabase.co/auth/v1/callback`

3. **Database Tables**
   Run these SQL migrations in Supabase SQL Editor:

```sql
-- User profiles table
CREATE TABLE user_profiles (
  id UUID REFERENCES auth.users(id) PRIMARY KEY,
  display_name TEXT,
  email TEXT,
  spotify_user_id TEXT UNIQUE,
  avatar_url TEXT,
  spotify_connected BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Spotify tokens table
CREATE TABLE spotify_tokens (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) UNIQUE,
  spotify_user_id TEXT,
  access_token TEXT,
  refresh_token TEXT,
  expires_at TIMESTAMP WITH TIME ZONE,
  token_type TEXT DEFAULT 'Bearer',
  scope TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE spotify_tokens ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can view own profile" ON user_profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON user_profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON user_profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Users can view own tokens" ON spotify_tokens FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can update own tokens" ON spotify_tokens FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own tokens" ON spotify_tokens FOR INSERT WITH CHECK (auth.uid() = user_id);
```

## How Authentication Works

1. **Initial Load**: App checks for existing Supabase session
2. **Unauthenticated**: User redirected to `/login` page
3. **Login Flow**: 
   - User clicks "Login with Spotify"
   - Redirects to Supabase OAuth endpoint
   - Spotify prompts for authorization (forced with `show_dialog=true`)
   - User redirected back to `/spotify-auth-success.html`
   - Session established and stored
   - User redirected to app home

4. **Protected Routes**: All routes except `/login` require authentication
5. **Session Persistence**: Sessions persist across browser restarts
6. **Auto-Refresh**: Supabase automatically refreshes tokens

## Important Security Notes

- **NEVER** expose `SUPABASE_SERVICE_ROLE_KEY` in client code
- **ALWAYS** use environment variables for sensitive data
- **NEVER** commit actual keys to version control
- Service role keys should only be used in server-side code

## Local Development

1. Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```

2. Fill in your actual values in `.env.local`

3. Install dependencies:
   ```bash
   npm install
   ```

4. Start development server:
   ```bash
   npm run dev
   ```

5. Test authentication flow:
   - Visit `http://localhost:5173`
   - Should redirect to `/login`
   - Click "Login with Spotify" to test OAuth

## Testing

Run the automated authentication tests:

```bash
# Start dev server first
npm run dev

# In another terminal, run Cypress tests
npm run cypress:open
```

The test suite covers:
- Redirect to login for unauthenticated users
- OAuth redirect flow
- Protected route functionality
- NavBar/profile dropdown interactions
- Sign out behavior

## Troubleshooting

### Common Issues

1. **"Missing SUPABASE env vars" error**
   - Ensure `.env.local` exists with correct values
   - Restart dev server after adding env vars

2. **OAuth redirect errors**
   - Check Spotify redirect URIs match exactly
   - Verify Supabase Spotify provider is configured
   - Ensure Client Secret is set in Supabase

3. **Session not persisting**
   - Check browser localStorage for Supabase session
   - Verify `persistSession: true` in Supabase client config

4. **Spotify API errors**
   - Verify all required scopes are requested
   - Check token expiration and refresh logic

### Debug Mode

Enable debug logging by checking browser console for:
- `[Auth]` prefix for authentication events
- `[AuthContext]` for auth context operations
- Network tab for OAuth requests

## Production Deployment

1. Update environment variables for production URLs
2. Configure production redirect URIs in Spotify dashboard
3. Enable HTTPS (required for OAuth)
4. Test complete auth flow in production
5. Monitor auth error rates and user feedback

## Support

For authentication issues:
1. Check browser console for error messages
2. Verify all environment variables are set
3. Ensure Spotify and Supabase configurations match
4. Review this documentation for common solutions
