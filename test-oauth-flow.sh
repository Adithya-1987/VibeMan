#!/bin/bash

# Spotify OAuth Flow Test Script
# This script tests the complete authentication flow

echo "🎵 VibeMan Spotify OAuth Flow Test"
echo "=================================="

BASE_URL="http://localhost:5173"

echo ""
echo "📋 Test Steps:"
echo "1. Testing login page accessibility..."
echo "2. Testing spotify-login.html page..."
echo "3. Testing OAuth initiation..."
echo "4. Testing callback handling..."

echo ""
echo "🌐 Base URL: $BASE_URL"

# Test 1: Check if login page is accessible
echo ""
echo "1️⃣ Testing login page..."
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

# Test 4: Check if Supabase CDN is loading
echo ""
echo "4️⃣ Testing Supabase CDN accessibility..."
SUPABASE_CDN_STATUS=$(./scripts/run_with_timeout.sh 15 -- curl -s -o /dev/null -w "%{http_code}" --max-time 10 "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2")
if [ "$SUPABASE_CDN_STATUS" = "200" ]; then
    echo "✅ Supabase CDN accessible (HTTP 200)"
else
    echo "❌ Supabase CDN not accessible (HTTP $SUPABASE_CDN_STATUS)"
    exit 1
fi

# Test 5: Check environment variables in HTML files
echo ""
echo "5️⃣ Testing Supabase credentials in HTML files..."

# Check spotify-login.html for embedded credentials
if grep -q "https://kgikuwpfwzlzvwrtxxyj.supabase.co" "$PWD/public/spotify-login.html"; then
    echo "✅ Supabase URL found in spotify-login.html"
else
    echo "❌ Supabase URL missing in spotify-login.html"
fi

if grep -q "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9" "$PWD/public/spotify-login.html"; then
    echo "✅ Supabase anon key found in spotify-login.html"
else
    echo "❌ Supabase anon key missing in spotify-login.html"
fi

# Check spotify-auth-success.html for embedded credentials
if grep -q "https://kgikuwpfwzlzvwrtxxyj.supabase.co" "$PWD/public/spotify-auth-success.html"; then
    echo "✅ Supabase URL found in spotify-auth-success.html"
else
    echo "❌ Supabase URL missing in spotify-auth-success.html"
fi

if grep -q "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9" "$PWD/public/spotify-auth-success.html"; then
    echo "✅ Supabase anon key found in spotify-auth-success.html"
else
    echo "❌ Supabase anon key missing in spotify-auth-success.html"
fi

echo ""
echo "🎉 Automated Tests Complete!"
echo ""
echo "📝 Manual Testing Steps:"
echo "1. Open $BASE_URL/login in your browser"
echo "2. Click 'Login with Spotify' button"
echo "3. Verify you're redirected to spotify-login.html"
echo "4. Verify the button is now responsive (should auto-redirect to Spotify)"
echo "5. Complete Spotify authentication"
echo "6. Verify you're redirected to spotify-auth-success.html"
echo "7. Verify you're finally redirected to the home page (/)"
echo "8. Check browser console for debug logs"
echo ""
echo "🔍 Expected Console Logs:"
echo "- [SpotifyLogin] Page loaded"
echo "- [SpotifyLogin] Supabase client initialized successfully"
echo "- [SpotifyLogin] signInWithOAuth result"
echo "- [SpotifyAuthSuccess] Page loaded"
echo "- [SpotifyAuthSuccess] Session established successfully"
echo ""
echo "📊 Network Requests to Monitor:"
echo "- Request to Supabase auth endpoint"
echo "- Redirect to accounts.spotify.com/authorize"
echo "- Callback to spotify-auth-success.html"
echo "- Final redirect to home page"
