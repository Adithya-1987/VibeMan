# VibeMan Changelog

## [Version 1.2.0] - 2025-11-11

### 🚀 MAJOR FEATURES
- **feat(auth): comprehensive Spotify OAuth fix with serverless fallback**
- Added robust error handling and retry logic for OAuth flows
- Implemented serverless fallback function for when Supabase OAuth fails
- Enhanced diagnostic tools and logging system

### 🔧 BUG FIXES
- **fix(auth): resolved "Error getting user profile from external provider"**
- Fixed OAuth callback handling for completed sessions vs authorization codes
- Added comprehensive console logging for OAuth troubleshooting
- Improved error messages with actionable remediation steps
- Fixed redirect URI mismatch issues and configuration validation

### 🛠️ TECHNICAL IMPROVEMENTS
- Added `spotify_token_check.sh` script for OAuth diagnostics
- Created serverless exchange function (`api/spotify-exchange.js`)
- Enhanced callback page with detailed error analysis and fallback logic
- Added comprehensive debug logging to localStorage and console
- Implemented exponential backoff retry for transient OAuth failures
- Added support for multiple deployment platforms (Netlify, Vercel, AWS)

### 📚 DOCUMENTATION
- Added comprehensive `README-OAUTH.md` with setup and troubleshooting guide
- Created `upload_oauth_log.sh` for collecting debug information
- Added security guidelines for handling OAuth secrets
- Included step-by-step deployment instructions

### 🔒 SECURITY
- Implemented proper separation of client-side and server-side secrets
- Added environment variable validation and security warnings
- Enhanced protection against secret exposure in git

---

## [Version 1.1.1] - 2025-11-08

### 🔧 BUG FIXES
- **fix(ui): resolved blank screen caused by React context init crash and missing loading fallback**
- Fixed nested BrowserRouter components causing routing conflicts
- Added ErrorBoundary component to prevent blank screens on crashes
- Improved AuthContext error handling and initialization flow
- Fixed Login component to use correct AuthContext import
- Enhanced loading states with proper visual feedback
- Added better environment variable validation and error messages

### 🛠️ TECHNICAL IMPROVEMENTS
- Moved BrowserRouter from main.jsx to App.jsx for proper routing structure
- Added comprehensive error boundaries with user-friendly error display
- Improved console logging for debugging authentication issues
- Added test route for basic UI verification
- Enhanced protected route loading states

### 📁 FILES MODIFIED
- `src/main.jsx` - Removed nested BrowserRouter, added ErrorBoundary
- `src/App.jsx` - Added BrowserRouter, improved loading states, added test route
- `src/context/AuthContext.jsx` - Better error handling, proper initialization
- `src/pages/Login.jsx` - Simplified with visible UI, fixed context import
- `src/pages/Home.jsx` - Fixed context import
- `src/lib/supabaseClient.js` - Better error messages for missing env vars
- `src/components/ErrorBoundary.jsx` - New error boundary component
- `src/pages/TestPage.jsx` - New test page for UI verification

---

## [Version 1.1.0] - 2025-11-08

### 🚨 BREAKING CHANGES
- **Removed developer auto-login behavior** - App now properly redirects unauthenticated users to `/login`
- **Updated auth flow** - Login button now uses AuthContext method instead of direct href redirect
- **Simplified routing** - Removed complex Shell layout, using direct ProtectedRoute pattern

### ✨ NEW FEATURES
- **Proper OAuth flow** - Spotify login now forces user authentication with `show_dialog=true`
- **Enhanced NavBar** - Interactive profile dropdown with working navigation links
- **Comprehensive test suite** - Added Cypress e2e tests for authentication flow
- **Debug logging** - Added development mode detection of suspicious localStorage keys

### 🔧 SECURITY FIXES
- **Removed hard-coded Supabase keys** from public HTML files
- **Cleaned up dev tokens** - Added detection and warning for dev tokens in localStorage
- **Environment variable validation** - Proper error handling for missing env vars
- **No service role exposure** - Ensured no service role keys in client code

### 🐛 BUG FIXES
- **Fixed auto-login issue** - App no longer automatically logs in developer accounts
- **NavBar interactivity** - Profile dropdown and navigation links now work correctly
- **Session management** - Improved auth state handling and cleanup
- **URL cleanup** - Better handling of OAuth callback URL parameters

### 📁 FILE CHANGES
- `src/lib/supabaseClient.js` - Simplified client configuration with debug logging
- `src/context/AuthContext.jsx` - Removed developer account detection, streamlined auth flow
- `src/App.jsx` - Simplified routing with proper ProtectedRoute implementation
- `src/pages/Login.jsx` - Updated to use AuthContext signInWithSpotify method
- `src/components/NavBar.jsx` - New interactive navigation component
- `public/spotify-auth-success.html` - Removed hard-coded Supabase keys
- `public/spotify-login.html` - Removed hard-coded Supabase keys
- `package.json` - Added Cypress test scripts
- `cypress/` - Complete e2e test suite for auth flow

### 📚 DOCUMENTATION
- `README-auth.md` - Comprehensive authentication setup guide
- `.env.example` - Template for environment variables
- `CHANGELOG.md` - This changelog file

### 🧪 TESTING
- Added Cypress e2e tests covering:
  - Unauthenticated redirect to `/login`
  - OAuth redirect flow verification
  - Protected route functionality
  - NavBar and profile dropdown interactions
  - Sign out behavior
  - Loading states

### ⚙️ DEVELOPER EXPERIENCE
- Better error messages for missing configuration
- Debug logging for development environment
- Clear separation between client and server-side secrets
- Improved test coverage for critical auth flows

### 🔍 MIGRATION NOTES
If upgrading from previous version:

1. **Environment variables** - Ensure all required env vars are set in `.env.local`
2. **Spotify redirect URIs** - Update to include `http://localhost:5173/spotify-auth-success.html`
3. **Database schema** - Run provided SQL migrations for user_profiles and spotify_tokens tables
4. **Clear dev tokens** - Clear any existing dev tokens from localStorage:
   ```javascript
   localStorage.clear();
   ```

### 🐳 DEPLOYMENT NOTES
- **Required env vars** - All environment variables must be set in production
- **HTTPS requirement** - OAuth requires HTTPS in production
- **CORS configuration** - Ensure Supabase allows your production domain
- **Redirect URIs** - Update all Spotify redirect URIs for production URLs

---

## [Version 1.0.0] - Previous Release

### 🎵 Initial Features
- Basic Spotify integration
- Supabase authentication setup
- React + Vite application structure
- Music player interface

---

## Security Notes

### Version 1.1.1 Security Improvements
- ✅ Added comprehensive error boundaries
- ✅ Improved environment variable validation
- ✅ Better error logging for debugging
- ✅ No service role keys in client code

### Version 1.1.0 Security Improvements
- ✅ No service role keys in client code
- ✅ Proper environment variable handling
- ✅ OAuth flow forces user consent
- ✅ Debug logging for dev token detection
- ✅ Comprehensive test coverage

### Previous Security Issues (Resolved)
- ❌ Hard-coded Supabase keys in HTML files (REMOVED)
- ❌ Developer auto-login behavior (FIXED)
- ❌ Exposed service role keys (REMOVED)
- ❌ Missing OAuth consent enforcement (FIXED)
- ❌ Blank screen on auth errors (FIXED)

---

## Support

For issues with authentication after version 1.1.1:
1. Check browser console for detailed error messages
2. Verify environment variables are properly set
3. Check if ErrorBoundary shows specific error details
4. Review `README-auth.md` for setup instructions

For general issues, please refer to the main project documentation.
