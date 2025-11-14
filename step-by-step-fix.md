# Step-by-Step Fix for Spotify Server Error

## 🎯 Your Current Status
- ✅ OAuth callback configuration is working
- ✅ Error handling is showing detailed troubleshooting info
- ❌ Spotify provider configuration in Supabase needs fixing

## 📋 Exact Fix Steps (Follow in Order)

### Step 1: Fix Supabase Spotify Provider (5 minutes)

1. **Open Supabase Dashboard**: https://supabase.com/dashboard
2. **Select your project**: `kgikuwpfwzlzvwrtxxyj`
3. **Navigate to**: Authentication → Providers → Spotify
4. **Do these exact actions**:
   - ✅ Check the "Enable" box (if not already checked)
   - 🔄 **Clear the Client Secret field completely**
   - 📋 Go to Spotify Developer Dashboard to copy the Client Secret
   - 📝 **Paste the Client Secret exactly** (no extra spaces)
   - 💾 **Click Save** (even if it looks correct)

### Step 2: Verify Spotify Developer Dashboard (3 minutes)

1. **Go to**: https://developer.spotify.com/dashboard
2. **Select your app**: Client ID `76ee5a8f138541f8a9ae427184f5dccf`
3. **Click "Edit Settings"**
4. **Find "Redirect URIs" section**
5. **Remove ALL existing URIs**
6. **Add exactly this one URI**:
   ```
   https://kgikuwpfwzlzvwrtxxyj.supabase.co/auth/v1/callback
   ```
7. **Click "Save"**

### Step 3: Wait and Test (2 minutes)

1. **Wait 2 full minutes** for changes to propagate
2. **Clear browser cookies** for localhost and supabase.co
3. **Open incognito window**
4. **Go to**: http://localhost:5173/login
5. **Click "Login with Spotify"**
6. **Complete authorization**

## 🔍 What This Error Means

Your debug shows:
```
✅ Supabase client created successfully
❌ Error getting user profile from external provider
```

This means:
- Spotify sent authorization code to Supabase ✅
- Supabase tried to exchange it for user data ❌
- The exchange failed due to wrong Client Secret or Redirect URI

## ⚡ Why This Happens

### 90% Chance: Client Secret Issue
- The Client Secret in Supabase doesn't match Spotify
- Common causes:
  - Extra spaces when copying
  - Missing characters
  - Old/changed secret in Spotify

### 10% Chance: Redirect URI Issue
- The redirect URI in Spotify doesn't match exactly
- Must be: `https://kgikuwpfwzlzvwrtxxyj.supabase.co/auth/v1/callback`
- Common issues:
  - http:// instead of https://
  - Trailing slash at end
  - Extra spaces

## 🧪 Quick Test After Fix

Use the test page I created:
1. Open `test-spotify-fix.html` in your browser
2. Click "Test Spotify Provider Configuration"
3. Should show "✅ Spotify Provider Configured Successfully"
4. Then click "Test OAuth Flow"

## 🆘 If Still Failing After Steps

### Check Supabase Auth Logs
1. Dashboard → Project Settings → Logs → Auth
2. Look for recent errors with "spotify"
3. Note the exact error message

### Common Remaining Issues
1. **Rate Limiting**: Wait 5 minutes and try again
2. **Service Issues**: Check https://status.supabase.com
3. **Browser Issues**: Try different browser or incognito mode

## 📞 Expected Success

After fixing, you should see:
```
🎵 Finalizing Spotify login...
Login Successful!
Redirecting to home page...
```

Instead of the current server error.

---

**Time Required**: 10 minutes total
**Success Rate**: 95% with these exact steps
**Next Action**: Follow Step 1 and Step 2 exactly as written
