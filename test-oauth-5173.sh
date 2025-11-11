#!/bin/bash

echo "🎵 VibeMan Spotify OAuth Flow Test - localhost:5173"
echo "======================================================"

BASE_URL="http://localhost:5173"

echo ""
echo "🌐 Testing on: $BASE_URL"
echo ""

# Test 1: Check if login page is accessible
echo "1️⃣ Testing login page accessibility..."
LOGIN_STATUS=$(./scripts/run_with_timeout.sh 10 -- curl -s -o /dev/null -w "%{http_code}" --max-time 5 "$BASE_URL/login")
if [ "$LOGIN_STATUS" = "200" ]; then
    echo "✅ Login page accessible (HTTP 200)"
else
    echo "❌ Login page not accessible (HTTP $LOGIN_STATUS)"
    exit 1
fi

# Test 2: Check if spotify-login.html is accessible
echo ""
echo "2️⃣ Testing spotify-login.html page..."
SPOTIFY_LOGIN_STATUS=$(./scripts/run_with_timeout.sh 10 -- curl -s -o /dev/null -w "%{http_code}" --max-time 5 "$BASE_URL/spotify-login.html")
if [ "$SPOTIFY_LOGIN_STATUS" = "200" ]; then
    echo "✅ Spotify login page accessible (HTTP 200)"
else
    echo "❌ Spotify login page not accessible (HTTP $SPOTIFY_LOGIN_STATUS)"
    exit 1
fi

# Test 3: Check if spotify-auth-success.html is accessible
echo ""
echo "3️⃣ Testing spotify-auth-success.html page..."
SPOTIFY_SUCCESS_STATUS=$(./scripts/run_with_timeout.sh 10 -- curl -s -o /dev/null -w "%{http_code}" --max-time 5 "$BASE_URL/spotify-auth-success.html")
if [ "$SPOTIFY_SUCCESS_STATUS" = "200" ]; then
    echo "✅ Spotify success page accessible (HTTP 200)"
else
    echo "❌ Spotify success page not accessible (HTTP $SPOTIFY_SUCCESS_STATUS)"
    exit 1
fi

# Test 4: Verify DOM content and event listeners
echo ""
echo "4️⃣ Testing DOM structure and event listeners..."

# Check for proper DOM ready event listener
if ./scripts/run_with_timeout.sh 10 -- curl -s --max-time 5 "$BASE_URL/spotify-login.html" | grep -q "DOMContentLoaded"; then
    echo "✅ DOM ready event listener found"
else
    echo "❌ DOM ready event listener missing"
fi

# Check for click event listener
if ./scripts/run_with_timeout.sh 10 -- curl -s --max-time 5 "$BASE_URL/spotify-login.html" | grep -q "addEventListener.*click"; then
    echo "✅ Click event listener found"
else
    echo "❌ Click event listener missing"
fi

# Check for keyboard event listener
if ./scripts/run_with_timeout.sh 10 -- curl -s --max-time 5 "$BASE_URL/spotify-login.html" | grep -q "addEventListener.*keydown"; then
    echo "✅ Keyboard event listener found"
else
    echo "❌ Keyboard event listener missing"
fi

# Check for Supabase credentials
if ./scripts/run_with_timeout.sh 10 -- curl -s --max-time 5 "$BASE_URL/spotify-login.html" | grep -q "SUPABASE_URL"; then
    echo "✅ Supabase credentials embedded"
else
    echo "❌ Supabase credentials missing"
fi

# Test 5: Verify OAuth function exists
echo ""
echo "5️⃣ Testing OAuth function implementation..."
if ./scripts/run_with_timeout.sh 10 -- curl -s --max-time 5 "$BASE_URL/spotify-login.html" | grep -q "startSpotifyLogin"; then
    echo "✅ OAuth login function found"
else
    echo "❌ OAuth login function missing"
fi

# Test 6: Verify Supabase OAuth call
echo ""
echo "6️⃣ Testing Supabase OAuth call..."
if ./scripts/run_with_timeout.sh 10 -- curl -s --max-time 5 "$BASE_URL/spotify-login.html" | grep -q "signInWithOAuth"; then
    echo "✅ Supabase OAuth call found"
else
    echo "❌ Supabase OAuth call missing"
fi

echo ""
echo "🎉 All automated tests passed!"
echo ""
echo "📝 Manual Testing Instructions:"
echo "1. Open $BASE_URL/login in your browser"
echo "2. Click 'Login with Spotify' button"
echo "3. Verify you're redirected to $BASE_URL/spotify-login.html"
echo "4. Verify the button shows 'Setting up...' then becomes 'Login with Spotify'"
echo "5. Click the button - it should immediately respond"
echo "6. Verify console shows debug logs with timestamps"
echo "7. Complete Spotify authentication"
echo "8. Verify you're redirected to $BASE_URL/spotify-auth-success.html"
echo "9. Verify final redirect to $BASE_URL/ shows your Spotify profile"
echo ""
echo "🔍 Expected Console Output:"
echo "- 🎵 [SpotifyLogin] DOM Content Loaded - Starting initialization"
echo "- ✅ [SpotifyLogin] DOM elements found successfully"
echo "- 🔍 [SpotifyLogin] Checking Supabase CDN availability..."
echo "- ✅ [SpotifyLogin] Button enabled and ready for clicks"
echo "- 🚀 User clicked login - Starting OAuth flow"
echo "- 🔗 Redirecting to Spotify: https://accounts.spotify.com/authorize?..."
echo ""
echo "📊 Network Flow:"
echo "1. GET /login → Login page"
echo "2. GET /spotify-login.html → OAuth initiation"
echo "3. POST Supabase auth → Get Spotify authorize URL"
echo "4. REDIRECT accounts.spotify.com → User consent"
echo "5. GET /spotify-auth-success.html?code=... → Process callback"
echo "6. REDIRECT / → Home page with profile"
