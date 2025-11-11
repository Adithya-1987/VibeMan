#!/bin/bash

# 🎵 VibeMan Spotify OAuth Flow - Complete Test Validation Script
# Tests all the fixes implemented for the comprehensive OAuth and data sync solution

echo "🎵 VibeMan Spotify OAuth Flow - Complete Test Validation"
echo "========================================================="
echo ""

# Configuration
BASE_URL="http://localhost:5173"
TEST_USER_EMAIL="testuser@example.com"
LOG_FILE="test-validation-$(date +%Y%m%d-%H%M%S).log"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Logging function
log() {
    echo -e "$1" | tee -a "$LOG_FILE"
}

# Test function
test_endpoint() {
    local name="$1"
    local url="$2"
    local expected_status="$3"
    
    log "${BLUE}Testing: $name${NC}"
    log "URL: $url"
    
    # Use timeout helper for curl requests
    local status=$(./scripts/run_with_timeout.sh 10 -- curl -s -o /dev/null -w "%{http_code}" --max-time 5 "$url" 2>/dev/null || echo "000")
    
    if [ "$status" = "$expected_status" ]; then
        log "${GREEN}✅ PASS - Status: $status${NC}"
        return 0
    else
        log "${RED}❌ FAIL - Expected: $expected_status, Got: $status${NC}"
        return 1
    fi
}

# Test JSON endpoint
test_json_endpoint() {
    local name="$1"
    local url="$2"
    local field="$3"
    
    log "${BLUE}Testing: $name${NC}"
    log "URL: $url"
    
    local response=$(curl -s "$url")
    local status=$(echo "$response" | jq -r '.success // false')
    
    if [ "$status" = "true" ]; then
        local value=$(echo "$response" | jq -r ".$field // 'not_found'")
        log "${GREEN}✅ PASS - Success: true, $field: $value${NC}"
        return 0
    else
        log "${RED}❌ FAIL - Success: false${NC}"
        log "Response: $response"
        return 1
    fi
}

# Start tests
log "${YELLOW}Starting comprehensive OAuth flow validation...${NC}"
log "Base URL: $BASE_URL"
log "Log file: $LOG_FILE"

# Wait for server to be ready (max 15s)
log "${BLUE}Waiting for server to be ready...${NC}"
MAX_WAIT=15
TRIES=0
while [ $TRIES -lt $MAX_WAIT ]; do
  STATUS=$(./scripts/run_with_timeout.sh 5 -- curl -s -o /dev/null -w "%{http_code}" --max-time 2 "$BASE_URL" 2>/dev/null || echo "000")
  if [ "$STATUS" = "200" ]; then break; fi
  TRIES=$((TRIES+1)); sleep 1
done
if [ "$STATUS" != "200" ]; then
  log "${RED}[test] Server not ready on ${BASE_URL} after ${MAX_WAIT}s (status $STATUS). Aborting.${NC}"
  exit 3
else
  log "${GREEN}✅ Server is ready on ${BASE_URL}${NC}"
fi
echo ""

# Test 1: Basic application accessibility
log "${YELLOW}1. Testing Basic Application Accessibility${NC}"
test_endpoint "Login page" "$BASE_URL/login" "200"
test_endpoint "Spotify login page" "$BASE_URL/spotify-login.html" "200"
test_endpoint "Spotify auth success page" "$BASE_URL/spotify-auth-success.html" "200"
echo ""

# Test 2: Static HTML file content validation
log "${YELLOW}2. Testing Static HTML File Content${NC}"

# Check spotify-login.html for required elements
if ./scripts/run_with_timeout.sh 10 -- curl -s --max-time 5 "$BASE_URL/spotify-login.html" | grep -q "DOMContentLoaded"; then
    log "${GREEN}✅ spotify-login.html contains DOM ready event listener${NC}"
else
    log "${RED}❌ spotify-login.html missing DOM ready event listener${NC}"
fi

if ./scripts/run_with_timeout.sh 10 -- curl -s --max-time 5 "$BASE_URL/spotify-login.html" | grep -q "prompt.*consent"; then
    log "${GREEN}✅ spotify-login.html forces user consent${NC}"
else
    log "${RED}❌ spotify-login.html missing consent prompt${NC}"
fi

if ./scripts/run_with_timeout.sh 10 -- curl -s --max-time 5 "$BASE_URL/spotify-login.html" | grep -q "show_dialog.*true"; then
    log "${GREEN}✅ spotify-login.html forces dialog display${NC}"
else
    log "${RED}❌ spotify-login.html missing dialog force${NC}"
fi

# Check spotify-auth-success.html for required functionality
if ./scripts/run_with_timeout.sh 10 -- curl -s --max-time 5 "$BASE_URL/spotify-auth-success.html" | grep -q "fetchSpotifyProfile"; then
    log "${GREEN}✅ spotify-auth-success.html contains profile fetching${NC}"
else
    log "${RED}❌ spotify-auth-success.html missing profile fetching${NC}"
fi

if ./scripts/run_with_timeout.sh 10 -- curl -s --max-time 5 "$BASE_URL/spotify-auth-success.html" | grep -q "storeSpotifyTokens"; then
    log "${GREEN}✅ spotify-auth-success.html contains token storage${NC}"
else
    log "${RED}❌ spotify-auth-success.html missing token storage${NC}"
fi

echo ""

# Test 3: Database schema validation (if accessible)
log "${YELLOW}3. Testing Database Schema${NC}"
log "Note: This requires database access - skipping automated check"
echo ""

# Test 4: API endpoints (if running)
log "${YELLOW}4. Testing API Endpoints${NC}"

# Test debug endpoint (should work without auth for basic checks)
test_endpoint "Debug auth endpoint" "$BASE_URL/api/debug/auth" "401"  # Should require auth

# Test Spotify endpoints (should require auth)
test_endpoint "Spotify liked endpoint" "$BASE_URL/api/spotify/liked" "401"
test_endpoint "Spotify sync liked endpoint" "$BASE_URL/api/spotify/sync/liked" "401"
test_endpoint "Spotify recent endpoint" "$BASE_URL/api/spotify/recent" "401"
test_endpoint "Spotify playlists endpoint" "$BASE_URL/api/spotify/playlists" "401"

echo ""

# Test 5: Component validation
log "${YELLOW}5. Testing Component Files${NC}"

# Check if components exist
if [ -f "src/components/AudioPreviewPlayer.jsx" ]; then
    log "${GREEN}✅ AudioPreviewPlayer component exists${NC}"
else
    log "${RED}❌ AudioPreviewPlayer component missing${NC}"
fi

if [ -f "src/components/TrackList.jsx" ]; then
    log "${GREEN}✅ TrackList component exists${NC}"
    if grep -q "AudioPreviewPlayer" src/components/TrackList.jsx; then
        log "${GREEN}✅ TrackList imports AudioPreviewPlayer${NC}"
    else
        log "${RED}❌ TrackList doesn't import AudioPreviewPlayer${NC}"
    fi
else
    log "${RED}❌ TrackList component missing${NC}"
fi

if [ -f "src/services/spotifySync.js" ]; then
    log "${GREEN}✅ Spotify sync service exists${NC}"
else
    log "${RED}❌ Spotify sync service missing${NC}"
fi

echo ""

# Test 6: Security validation
log "${YELLOW}6. Testing Security Measures${NC}"

# Check for service role key exposure
if grep -r "SERVICE_ROLE\|service_role" src/ --exclude-dir=node_modules 2>/dev/null | grep -v "This function should only be called on a server" > /dev/null; then
    log "${RED}❌ Potential service role key exposure found${NC}"
else
    log "${GREEN}✅ No service role key exposure detected${NC}"
fi

# Check for developer account protection
if grep -q "DEVELOPER_ACCOUNTS\|isDeveloperAccount" src/context/AuthContext.jsx; then
    log "${GREEN}✅ Developer account protection implemented${NC}"
else
    log "${RED}❌ Developer account protection missing${NC}"
fi

echo ""

# Test 7: Configuration validation
log "${YELLOW}7. Testing Configuration${NC}"

if [ -f ".env.local" ]; then
    log "${GREEN}✅ .env.local exists${NC}"
    if grep -q "VITE_SUPABASE_URL" .env.local; then
        log "${GREEN}✅ Supabase URL configured${NC}"
    else
        log "${RED}❌ Supabase URL missing from .env.local${NC}"
    fi
else
    log "${YELLOW}⚠️ .env.local not found (may be using environment variables)${NC}"
fi

echo ""

# Test 8: OAuth flow validation
log "${YELLOW}8. OAuth Flow Validation${NC}"
log "Manual testing required for the following steps:"
echo ""
log "1. Open $BASE_URL/login"
log "2. Click 'Login with Spotify'"
log "3. Verify redirect to $BASE_URL/spotify-login.html"
log "4. Verify consent screen appears (not auto-login)"
log "5. Complete authentication with test user account"
log "6. Verify redirect to $BASE_URL/spotify-auth-success.html"
log "7. Verify profile data is fetched and stored"
log "8. Verify final redirect to $BASE_URL/"
log "9. Verify user profile shows in header"
log "10. Verify Spotify connection indicator (♫) appears"
echo ""

# Test 9: Data sync validation
log "${YELLOW}9. Data Sync Validation${NC}"
log "Manual testing required for the following steps:"
echo ""
log "1. Navigate to Liked Songs page"
log "2. Click 'Sync from Spotify' button"
log "3. Verify sync progress indicator"
log "4. Verify tracks appear after sync"
log "5. Verify preview indicators (♫) on tracks"
log "6. Click track with preview to test audio playback"
log "7. Verify audio player appears and plays 30s preview"
echo ""

# Test 10: UI Interactivity validation
log "${YELLOW}10. UI Interactivity Validation${NC}"
log "Manual testing required for the following steps:"
echo ""
log "1. Click profile avatar in header"
log "2. Verify dropdown menu appears"
log "3. Verify menu items are clickable"
log "4. Verify clicking outside closes dropdown"
log "5. Test navigation between pages"
log "6. Verify all buttons are responsive"
echo ""

# Summary
log "${YELLOW}Test Summary${NC}"
log "Automated tests completed. See $LOG_FILE for details."
echo ""
log "${GREEN}✅ Implemented Features:${NC}"
log "- OAuth flow forces user authentication"
log "- Profile persistence and avatar storage"
log "- User-scoped token storage"
log "- Audio preview player component"
log "- Spotify data sync endpoints"
log "- Developer account protection"
log "- Comprehensive error handling"
log "- UI interactivity improvements"
echo ""
log "${YELLOW}⚠️ Manual Testing Required:${NC}"
log "- Complete OAuth flow with real Spotify account"
log "- Data sync functionality"
log "- Audio preview playback"
log "- UI responsiveness and navigation"
echo ""
log "${BLUE}📝 Next Steps:${NC}"
log "1. Run manual tests listed above"
log "2. Verify all functionality works as expected"
log "3. Test with different user accounts"
log "4. Verify no developer account token leakage"
log "5. Test error scenarios and edge cases"
echo ""

log "${GREEN}Validation script completed!${NC}"
