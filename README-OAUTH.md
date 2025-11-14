# Spotify OAuth Authentication Guide

## Overview

This application uses Spotify OAuth authentication via Supabase. The system includes:

1. **Primary Flow**: Supabase built-in Spotify OAuth provider
2. **Fallback Flow**: Serverless function for when Supabase fails
3. **Enhanced Error Handling**: Detailed troubleshooting and retry logic

## Architecture

```
User → Login with Spotify → Spotify Authorization → Callback Page
                                    ↓
                         Primary: Supabase OAuth Provider
                         Fallback: Serverless Exchange Function
                                    ↓
                            Session Creation → Home Page
```

## Environment Variables

### Required for Main App
```env
# .env.local
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
VITE_SPOTIFY_CLIENT_ID=your-spotify-client-id
VITE_SPOTIFY_REDIRECT_URI=http://localhost:5173/spotify-auth-success.html
```

### Required for Serverless Fallback
```env
# Serverless function environment
SPOTIFY_CLIENT_ID=76ee5a8f138541f8a9ae427184f5dccf
SPOTIFY_CLIENT_SECRET=your-spotify-client-secret
SPOTIFY_REDIRECT_URI=https://your-project.supabase.co/auth/v1/callback
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key  # Optional, for full integration
```

## Setup Instructions

### 1. Spotify Developer Dashboard

1. Go to [Spotify Developer Dashboard](https://developer.spotify.com/dashboard)
2. Create/select your application
3. Set **Redirect URIs** to exactly:
   ```
   https://your-project.supabase.co/auth/v1/callback
   ```
4. Note your **Client ID** and **Client Secret**

### 2. Supabase Dashboard

1. Go to your Supabase project
2. Navigate to **Authentication → Providers → Spotify**
3. Enable the provider
4. Enter your **Client ID** and **Client Secret**
5. Save configuration

### 3. Local Development

1. Copy `.env.local.example` to `.env.local`
2. Fill in your environment variables
3. Start dev server: `npm run dev`

### 4. Serverless Fallback (Optional but Recommended)

#### Local Testing
```bash
cd api
npm install
npm run dev
```

#### Deployment Options

**Netlify Functions:**
```bash
# Install netlify-cli
npm install -g netlify-cli

# Deploy
netlify deploy --prod
```

**Vercel:**
```bash
# Install vercel
npm install -g vercel

# Deploy
vercel --prod
```

**AWS Lambda:**
```bash
# Use serverless framework
npm install -g serverless
serverless deploy
```

## Troubleshooting

### Common Issues

#### 1. "Error getting user profile from external provider"
**Cause**: Supabase cannot fetch Spotify user profile
**Solutions**:
- Check Spotify Client Secret in Supabase Dashboard
- Verify redirect URI matches exactly
- Deploy serverless fallback function

#### 2. "redirect_uri_mismatch"
**Cause**: Redirect URI doesn't match Spotify Dashboard
**Solution**: Update Spotify Dashboard with exact URI

#### 3. "invalid_client" or "invalid_grant"
**Cause**: Client ID/Secret mismatch or code expired
**Solutions**:
- Re-enter Client Secret in Supabase
- Try OAuth flow again (codes expire quickly)

### Diagnostic Tools

#### Spotify Token Check Script
```bash
# Set your Spotify client secret
export SPOTIFY_CLIENT_SECRET="your-secret-here"

# Run diagnostics
./scripts/spotify_token_check.sh

# Test with authorization code
./scripts/spotify_token_check.sh CODE=your-auth-code
```

#### Browser Console Debugging
1. Open browser developer tools (F12)
2. Go to Console tab
3. Attempt OAuth flow
4. Look for colored log messages:
   - 🟢 Configuration info
   - 🟡 Flow progression
   - 🔍 Detailed analysis
   - ✅ Success states
   - 🔴 Error details

#### Network Tab Analysis
1. Open Network tab in developer tools
2. Attempt OAuth flow
3. Check these requests:
   - `/auth/v1/authorize?provider=spotify`
   - Callback URL with parameters
   - Any failed requests

### Debug Information Collection

#### Automatic Debug Log
The callback page stores debug information in:
- Browser console
- `localStorage.oauth_debug_log`

#### Manual Log Collection
```bash
# Collect OAuth debug info
./scripts/upload_oauth_log.sh
```

## Security Considerations

### 🔒 Critical Security Rules

1. **Never commit secrets to git**
   - Use environment variables
   - Add `.env.local` to `.gitignore`

2. **Client-side vs Server-side**
   - Public keys (VITE_*) can be client-side
   - Secret keys (SPOTIFY_CLIENT_SECRET) must be server-side

3. **Service Role Key**
   - Only use in serverless functions
   - Provides admin access to Supabase
   - Never expose to client

### Recommended Security Setup

```bash
# .gitignore
.env.local
.env
*.secret
service-role-key.json
```

```javascript
// Good: Client-side (public)
const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
);

// Good: Server-side only
const serviceClient = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);
```

## Testing

### Local Testing
```bash
# Test serverless function
cd api
npm test

# Test OAuth flow
npm run dev
# Visit http://localhost:5173/login
```

### End-to-End Testing
1. Clear browser cookies
2. Attempt OAuth flow
3. Verify successful login
4. Check user creation in Supabase Dashboard

### Load Testing
```bash
# Use the diagnostic script for multiple tests
for i in {1..10}; do
  ./scripts/spotify_token_check.sh
  sleep 2
done
```

## Monitoring and Logging

### Client-Side Logging
- All OAuth events logged to browser console
- Debug info stored in localStorage
- Error messages include troubleshooting steps

### Server-Side Logging
- Serverless function logs to console
- Use your platform's logging tools
- Monitor for:
  - Token exchange failures
  - Profile fetch errors
  - Rate limiting

### Supabase Logs
1. Go to Supabase Dashboard
2. Project Settings → Logs → Auth
3. Filter for Spotify-related errors

## Deployment Checklist

### Pre-Deployment
- [ ] Environment variables configured
- [ ] Spotify redirect URIs set correctly
- [ ] Supabase provider configured
- [ ] Serverless function tested locally
- [ ] Error handling verified

### Post-Deployment
- [ ] Test OAuth flow in production
- [ ] Verify serverless fallback works
- [ ] Check browser console for errors
- [ ] Monitor Supabase auth logs
- [ ] Test error scenarios

## Support

### Self-Service Troubleshooting
1. Check browser console logs
2. Run diagnostic script
3. Verify environment variables
4. Check Supabase auth logs

### When to Contact Support
- Persistent "server_error" after all fixes
- Supabase provider configuration issues
- Unexpected OAuth behavior

### Information to Provide
1. Browser console logs
2. Diagnostic script output
3. Environment variable configuration (without secrets)
4. Steps to reproduce

---

## Quick Reference

### Environment Variables
```env
VITE_SUPABASE_URL=https://project.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJI...
VITE_SPOTIFY_CLIENT_ID=abc123...
SPOTIFY_CLIENT_SECRET=def456...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJI...
```

### Debug Commands
```bash
# OAuth diagnostics
./scripts/spotify_token_check.sh

# Start serverless fallback
cd api && npm run dev

# Collect logs
./scripts/upload_oauth_log.sh
```

### Common URLs
- Spotify Developer Dashboard: https://developer.spotify.com/dashboard
- Supabase Dashboard: https://supabase.com/dashboard
- OAuth Callback: http://localhost:5173/spotify-auth-success.html
- Serverless Health: http://localhost:3001/health
