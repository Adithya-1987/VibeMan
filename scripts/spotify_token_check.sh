#!/bin/bash

# Spotify OAuth Token Exchange Diagnostic Script
# This script reproduces the token exchange and profile fetch to identify issues

set -euo pipefail

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}🎵 Spotify OAuth Token Exchange Diagnostic${NC}"
echo "=================================="
echo ""

# Required environment variables
SPOTIFY_CLIENT_ID="${SPOTIFY_CLIENT_ID:-76ee5a8f138541f8a9ae427184f5dccf}"
SPOTIFY_CLIENT_SECRET="${SPOTIFY_CLIENT_SECRET:-}"
REDIRECT_URI="${REDIRECT_URI:-https://kgikuwpfwzlzvwrtxxyj.supabase.co/auth/v1/callback}"
SUPABASE_URL="${SUPABASE_URL:-https://kgikuwpfwzlzvwrtxxyj.supabase.co}"

if [[ -z "$SPOTIFY_CLIENT_SECRET" ]]; then
    echo -e "${RED}❌ SPOTIFY_CLIENT_SECRET environment variable is required${NC}"
    echo "Please set it: export SPOTIFY_CLIENT_SECRET='your_secret_here'"
    exit 1
fi

echo -e "${YELLOW}📋 Configuration:${NC}"
echo "  Spotify Client ID: ${SPOTIFY_CLIENT_ID}"
echo "  Redirect URI: ${REDIRECT_URI}"
echo "  Supabase URL: ${SUPABASE_URL}"
echo ""

# Step 1: Test basic Spotify API connectivity
echo -e "${BLUE}🔍 Step 1: Testing Spotify API connectivity...${NC}"
curl_response=$(curl -s -w "HTTP_STATUS:%{http_code}" "https://accounts.spotify.com/api/token" \
    -d "grant_type=client_credentials" \
    -u "${SPOTIFY_CLIENT_ID}:${SPOTIFY_CLIENT_SECRET}")

http_status=$(echo "$curl_response" | grep -o 'HTTP_STATUS:[0-9]*' | cut -d: -f2)
response_body=$(echo "$curl_response" | sed -E 's/HTTP_STATUS:[0-9]*$//')

if [[ "$http_status" == "200" ]]; then
    echo -e "${GREEN}✅ Spotify API connectivity successful${NC}"
    access_token=$(echo "$response_body" | jq -r '.access_token' 2>/dev/null || echo "parse_error")
    echo "  Access token obtained: ${access_token:0:20}..."
else
    echo -e "${RED}❌ Spotify API connectivity failed${NC}"
    echo "  HTTP Status: $http_status"
    echo "  Response: $response_body"
    exit 1
fi

echo ""

# Step 2: Test profile fetch with the obtained token
echo -e "${BLUE}🔍 Step 2: Testing Spotify profile fetch...${NC}"
profile_response=$(curl -s -w "HTTP_STATUS:%{http_code}" \
    -H "Authorization: Bearer $access_token" \
    "https://api.spotify.com/v1/me")

profile_status=$(echo "$profile_response" | grep -o 'HTTP_STATUS:[0-9]*' | cut -d: -f2)
profile_body=$(echo "$profile_response" | sed -E 's/HTTP_STATUS:[0-9]*$//')

if [[ "$profile_status" == "200" ]]; then
    echo -e "${GREEN}✅ Profile fetch successful${NC}"
    
    # Parse profile information
    user_id=$(echo "$profile_body" | jq -r '.id' 2>/dev/null || echo "parse_error")
    display_name=$(echo "$profile_body" | jq -r '.display_name' 2>/dev/null || echo "parse_error")
    email=$(echo "$profile_body" | jq -r '.email' 2>/dev/null || echo "parse_error")
    country=$(echo "$profile_body" | jq -r '.country' 2>/dev/null || echo "parse_error")
    product=$(echo "$profile_body" | jq -r '.product' 2>/dev/null || echo "parse_error")
    
    echo "  User ID: $user_id"
    echo "  Display Name: $display_name"
    echo "  Email: $email"
    echo "  Country: $country"
    echo "  Product: $product"
    
    # Check for email presence (critical for Supabase)
    if [[ "$email" == "null" || "$email" == "parse_error" || -z "$email" ]]; then
        echo -e "${RED}❌ CRITICAL: Email is missing from profile${NC}"
        echo "  This will cause Supabase OAuth to fail!"
    else
        echo -e "${GREEN}✅ Email is present in profile${NC}"
    fi
else
    echo -e "${RED}❌ Profile fetch failed${NC}"
    echo "  HTTP Status: $profile_status"
    echo "  Response: $profile_body"
fi

echo ""

# Step 3: Test the OAuth authorize URL structure
echo -e "${BLUE}🔍 Step 3: Testing OAuth authorize URL structure...${NC}"
scopes="user-read-email user-read-private user-library-read user-read-recently-played"
state="test_state_$(date +%s)"

auth_url="https://accounts.spotify.com/authorize?response_type=code&client_id=${SPOTIFY_CLIENT_ID}&scope=${scopes}&redirect_uri=${REDIRECT_URI}&state=${state}"

echo "  Generated authorize URL:"
echo "  $auth_url"
echo ""
echo -e "${YELLOW}📝 Manual test instructions:${NC}"
echo "  1. Copy the URL above and open it in browser"
echo "  2. Complete the Spotify authorization"
echo "  3. Note the 'code' parameter in the redirect"
echo "  4. Run: ./scripts/spotify_token_check.sh with CODE=<code_from_redirect>"

# Step 4: If code is provided, test the full token exchange
if [[ -n "${CODE:-}" ]]; then
    echo ""
    echo -e "${BLUE}🔍 Step 4: Testing full token exchange with provided code...${NC}"
    
    token_response=$(curl -s -w "HTTP_STATUS:%{http_code}" \
        -d "grant_type=authorization_code" \
        -d "code=$CODE" \
        -d "redirect_uri=$REDIRECT_URI" \
        -u "${SPOTIFY_CLIENT_ID}:${SPOTIFY_CLIENT_SECRET}" \
        "https://accounts.spotify.com/api/token")

    token_status=$(echo "$token_response" | grep -o 'HTTP_STATUS:[0-9]*' | cut -d: -f2)
    token_body=$(echo "$token_response" | sed -E 's/HTTP_STATUS:[0-9]*$//')

    if [[ "$token_status" == "200" ]]; then
        echo -e "${GREEN}✅ Token exchange successful${NC}"
        
        # Parse token response
        access_token=$(echo "$token_body" | jq -r '.access_token' 2>/dev/null || echo "parse_error")
        refresh_token=$(echo "$token_body" | jq -r '.refresh_token' 2>/dev/null || echo "parse_error")
        expires_in=$(echo "$token_body" | jq -r '.expires_in' 2>/dev/null || echo "parse_error")
        scope=$(echo "$token_body" | jq -r '.scope' 2>/dev/null || echo "parse_error")
        
        echo "  Access Token: ${access_token:0:20}..."
        echo "  Refresh Token: ${refresh_token:0:20}..."
        echo "  Expires In: $expires_in seconds"
        echo "  Scope: $scope"
        
        # Test profile fetch with the user token
        echo ""
        echo -e "${BLUE}🔍 Step 5: Testing profile fetch with user token...${NC}"
        user_profile_response=$(curl -s -w "HTTP_STATUS:%{http_code}" \
            -H "Authorization: Bearer $access_token" \
            "https://api.spotify.com/v1/me")

        user_profile_status=$(echo "$user_profile_response" | grep -o 'HTTP_STATUS:[0-9]*' | cut -d: -f2)
        user_profile_body=$(echo "$user_profile_response" | sed -E 's/HTTP_STATUS:[0-9]*$//')

        if [[ "$user_profile_status" == "200" ]]; then
            echo -e "${GREEN}✅ User profile fetch successful${NC}"
            
            # Parse and display critical fields
            user_email=$(echo "$user_profile_body" | jq -r '.email' 2>/dev/null || echo "parse_error")
            user_id=$(echo "$user_profile_body" | jq -r '.id' 2>/dev/null || echo "parse_error")
            user_display_name=$(echo "$user_profile_body" | jq -r '.display_name' 2>/dev/null || echo "parse_error")
            
            echo "  User ID: $user_id"
            echo "  Display Name: $user_display_name"
            echo "  Email: $user_email"
            
            # Final assessment
            echo ""
            echo -e "${BLUE}📊 Final Assessment:${NC}"
            if [[ "$user_email" != "null" && "$user_email" != "parse_error" && -n "$user_email" ]]; then
                echo -e "${GREEN}✅ SUCCESS: All OAuth steps work correctly${NC}"
                echo "  The token exchange and profile fetch are working."
                echo "  If Supabase still fails, the issue is likely in Supabase provider configuration."
            else
                echo -e "${RED}❌ FAILURE: Email missing from user profile${NC}"
                echo "  This is the likely cause of Supabase OAuth failures."
                echo "  Check Spotify app scopes and user permissions."
            fi
        else
            echo -e "${RED}❌ User profile fetch failed${NC}"
            echo "  HTTP Status: $user_profile_status"
            echo "  Response: $user_profile_body"
        fi
    else
        echo -e "${RED}❌ Token exchange failed${NC}"
        echo "  HTTP Status: $token_status"
        echo "  Response: $token_body"
        
        # Analyze common errors
        if echo "$token_body" | grep -q "invalid_client"; then
            echo -e "${YELLOW}💡 Likely cause: Client ID/Secret mismatch${NC}"
        elif echo "$token_body" | grep -q "invalid_grant"; then
            echo -e "${YELLOW}💡 Likely cause: Authorization code expired or already used${NC}"
        elif echo "$token_body" | grep -q "redirect_uri_mismatch"; then
            echo -e "${YELLOW}💡 Likely cause: Redirect URI doesn't match Spotify Dashboard${NC}"
        fi
    fi
fi

echo ""
echo -e "${GREEN}🏁 Diagnostic complete${NC}"
echo "=================================="
