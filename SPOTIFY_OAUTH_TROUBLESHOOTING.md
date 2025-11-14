# Spotify OAuth Server Error Troubleshooting Guide

## ❌ Current Error
```
Error: server_error (unexpected_failure)
Message: Error getting user profile from external provider
```

## 🔍 Root Cause Analysis

This error indicates that Supabase successfully received the authorization code from Spotify, but failed when trying to exchange it for user data. This is typically a **server-side configuration issue** in Supabase.

## 🛠️ Step-by-Step Resolution

### 1. Check Supabase Spotify Provider Configuration

**Go to Supabase Dashboard → Authentication → Providers → Spotify**

✅ **Required Settings:**
- [ ] **Enable** checkbox is checked
- [ ] **Client ID** matches your Spotify Developer Dashboard exactly
- [ ] **Client Secret** is correct (re-enter if unsure)
- [ ] Click **Save** even if values look correct

🔍 **Common Issues:**
- Client Secret copied incorrectly (extra spaces, missing characters)
- Provider not enabled
- Outdated configuration that needs re-saving

### 2. Verify Spotify Developer Dashboard Settings

**Go to https://developer.spotify.com/dashboard → Your Application**

✅ **Required Redirect URIs:**
```
https://kgikuwpfwzlzvwrtxxyj.supabase.co/auth/v1/callback
```

🔍 **Common Issues:**
- Missing https:// prefix
- Trailing slash at the end
- Multiple similar URIs causing confusion
- HTTP instead of HTTPS

### 3. Check Spotify Application Scopes

**In Spotify Developer Dashboard → Your App → Edit Settings**

✅ **Required Scopes:**
```
user-read-email user-read-private user-library-read user-read-recently-played
```

🔍 **Common Issues:**
- Missing required scopes
- Scopes don't match between Spotify and Supabase

### 4. Verify Supabase Project Settings

**Go to Supabase Dashboard → Project Settings → API**

✅ **Required Settings:**
- [ ] **Project URL** is correct: `https://kgikuwpfwzlzvwrtxxyj.supabase.co`
- [ ] **Anonymous Key** is enabled and correct

### 5. Check Service Status

- **Spotify API Status**: https://status.spotify.dev
- **Supabase Status**: https://status.supabase.com

## 🧪 Testing Steps

### Step 1: Use Configuration Checker
1. Open your app in browser
2. Open Developer Console (F12)
3. Copy-paste contents of `check-spotify-config.js`
4. Run the script to verify configuration

### Step 2: Test OAuth Flow
1. Clear browser cookies for localhost and supabase.co
2. Open incognito/private window
3. Go to `http://localhost:5173/login`
4. Click "Login with Spotify"
5. Check the callback page for detailed error information

### Step 3: Check Supabase Auth Logs
1. Go to Supabase Dashboard → Project Settings → Logs → Auth
2. Look for recent error messages
3. Search for "spotify" or "oauth" in the logs

## 🔧 Quick Fixes

### Fix 1: Re-save Spotify Provider
1. Go to Supabase Dashboard → Authentication → Providers → Spotify
2. Clear and re-enter the Client Secret
3. Click Save
4. Wait 1-2 minutes
5. Try OAuth again

### Fix 2: Verify Redirect URI
1. Go to Spotify Developer Dashboard
2. Remove all existing redirect URIs
3. Add exactly: `https://kgikuwpfwzlzvwrtxxyj.supabase.co/auth/v1/callback`
4. Save changes
5. Wait 1-2 minutes for propagation

### Fix 3: Check Rate Limits
- Wait 2-3 minutes between attempts
- Use incognito window to avoid cookie conflicts
- Check if you've exceeded Spotify API rate limits

## 📊 Expected Success Flow

When working correctly, you should see:
```
✅ Supabase client created successfully
✅ Spotify provider is enabled and configured
✅ OAuth URL generated: https://accounts.spotify.com/authorize?...
✅ Authorization code received
✅ User profile fetched successfully
✅ Session established
✅ Redirect to home page
```

## 🆘 If Still Failing

### Check Environment Variables
Ensure your `.env.local` has:
```env
VITE_SUPABASE_URL=https://kgikuwpfwzlzvwrtxxyj.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### Review Debug Information
1. Check localStorage for `oauth_debug_log`
2. Open `debug-oauth-error.html` in your browser
3. Review browser console logs during OAuth flow

### Contact Support
If all configuration is correct and still failing:
- Check Supabase Auth logs for detailed error messages
- Contact Supabase support with the specific error details
- Verify your Spotify application is in good standing

---

**Status**: Configuration issue identified, fixes provided
**Next Action**: Follow the step-by-step resolution guide above
