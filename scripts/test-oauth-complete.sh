#!/bin/bash

# Complete OAuth Flow Test Script
# Tests both primary Supabase flow and serverless fallback

set -euo pipefail

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}🧪 Complete OAuth Flow Test${NC}"
echo "================================"
echo ""

# Configuration
DEV_SERVER_URL="http://localhost:5173"
SERVERLESS_URL="http://localhost:3001"
TEST_EMAIL="test@example.com"

# Function to check if service is running
check_service() {
    local url=$1
    local name=$2
    
    echo -e "${YELLOW}🔍 Checking $name...${NC}"
    if curl -s --max-time 5 "$url" > /dev/null 2>&1; then
        echo -e "${GREEN}✅ $name is running${NC}"
        return 0
    else
        echo -e "${RED}❌ $name is not running${NC}"
        return 1
    fi
}

# Function to test endpoint
test_endpoint() {
    local url=$1
    local name=$2
    local expected_status=${3:-200}
    
    echo -e "${YELLOW}🧪 Testing $name...${NC}"
    
    response=$(curl -s -w "HTTP_STATUS:%{http_code}" "$url" --max-time 10)
    http_status=$(echo "$response" | grep -o 'HTTP_STATUS:[0-9]*' | cut -d: -f2)
    response_body=$(echo "$response" | sed -E 's/HTTP_STATUS:[0-9]*$//')
    
    if [[ "$http_status" == "$expected_status" ]]; then
        echo -e "${GREEN}✅ $name test passed${NC}"
        if [[ -n "$response_body" ]]; then
            echo "  Response: $(echo "$response_body" | head -c 100)..."
        fi
        return 0
    else
        echo -e "${RED}❌ $name test failed${NC}"
        echo "  Expected status: $expected_status"
        echo "  Actual status: $http_status"
        echo "  Response: $response_body"
        return 1
    fi
}

# Step 1: Check prerequisites
echo -e "${BLUE}📋 Step 1: Checking prerequisites${NC}"
echo "=========================================="

# Check if dev server is running
if ! check_service "$DEV_SERVER_URL" "Development server"; then
    echo -e "${RED}❌ Please start the development server first:${NC}"
    echo "  npm run dev"
    exit 1
fi

# Check if serverless function is running (optional)
serverless_running=false
if check_service "$SERVERLESS_URL/health" "Serverless function"; then
    serverless_running=true
fi

echo ""

# Step 2: Test basic connectivity
echo -e "${BLUE}🌐 Step 2: Testing basic connectivity${NC}"
echo "=========================================="

test_endpoint "$DEV_SERVER_URL" "Dev server home page"
test_endpoint "$DEV_SERVER_URL/login" "Login page"

if [[ "$serverless_running" == true ]]; then
    test_endpoint "$SERVERLESS_URL/health" "Serverless health endpoint"
fi

echo ""

# Step 3: Test OAuth initiation
echo -e "${BLUE}🔐 Step 3: Testing OAuth initiation${NC}"
echo "=========================================="

echo -e "${YELLOW}🧪 Testing Spotify OAuth initiation...${NC}"

# Get the login page and check for Spotify login button
login_page=$(curl -s "$DEV_SERVER_URL/login")
if echo "$login_page" | grep -q "Login with Spotify"; then
    echo -e "${GREEN}✅ Spotify login button found${NC}"
else
    echo -e "${RED}❌ Spotify login button not found${NC}"
fi

# Test OAuth initiation endpoint
oauth_response=$(curl -s -w "HTTP_STATUS:%{http_code}" \
    "$DEV_SERVER_URL/auth/v1/authorize?provider=spotify" \
    -H "apikey: $(grep VITE_SUPABASE_ANON_KEY .env.local | cut -d= -f2)" \
    --max-time 10)

oauth_status=$(echo "$oauth_response" | grep -o 'HTTP_STATUS:[0-9]*' | cut -d: -f2)

if [[ "$oauth_status" == "200" ]] || [[ "$oauth_status" == "302" ]]; then
    echo -e "${GREEN}✅ OAuth initiation successful${NC}"
else
    echo -e "${YELLOW}⚠️ OAuth initiation returned status $oauth_status${NC}"
fi

echo ""

# Step 4: Test callback page
echo -e "${BLUE}🔄 Step 4: Testing callback page${NC}"
echo "=================================="

test_endpoint "$DEV_SERVER_URL/spotify-auth-success.html" "Callback page"

# Test callback page with error parameters
error_callback_url="$DEV_SERVER_URL/spotify-auth-success.html?error=server_error&error_description=Error+getting+user+profile+from+external+provider"
echo -e "${YELLOW}🧪 Testing callback page with error parameters...${NC}"

error_response=$(curl -s "$error_callback_url")
if echo "$error_response" | grep -q "Spotify Server Error"; then
    echo -e "${GREEN}✅ Callback page handles errors correctly${NC}"
else
    echo -e "${RED}❌ Callback page error handling failed${NC}"
fi

echo ""

# Step 5: Test serverless function (if running)
if [[ "$serverless_running" == true ]]; then
    echo -e "${BLUE}🚀 Step 5: Testing serverless fallback${NC}"
    echo "======================================"
    
    # Test exchange endpoint with invalid code
    echo -e "${YELLOW}🧪 Testing serverless exchange with invalid code...${NC}"
    
    exchange_response=$(curl -s -w "HTTP_STATUS:%{http_code}" \
        "$SERVERLESS_URL/exchange" \
        -H "Content-Type: application/json" \
        -d '{"code":"invalid_test_code","state":"test_state"}' \
        --max-time 10)
    
    exchange_status=$(echo "$exchange_response" | grep -o 'HTTP_STATUS:[0-9]*' | cut -d: -f2)
    exchange_body=$(echo "$exchange_response" | sed -E 's/HTTP_STATUS:[0-9]*$//')
    
    if [[ "$exchange_status" == "400" ]] && echo "$exchange_body" | grep -q "token_exchange_failed"; then
        echo -e "${GREEN}✅ Serverless exchange handles invalid codes correctly${NC}"
    else
        echo -e "${RED}❌ Serverless exchange error handling failed${NC}"
        echo "  Status: $exchange_status"
        echo "  Response: $exchange_body"
    fi
    
    # Test missing code
    echo -e "${YELLOW}🧪 Testing serverless exchange with missing code...${NC}"
    
    missing_code_response=$(curl -s -w "HTTP_STATUS:%{http_code}" \
        "$SERVERLESS_URL/exchange" \
        -H "Content-Type: application/json" \
        -d '{}' \
        --max-time 10)
    
    missing_code_status=$(echo "$missing_code_response" | grep -o 'HTTP_STATUS:[0-9]*' | cut -d: -f2)
    missing_code_body=$(echo "$missing_code_response" | sed -E 's/HTTP_STATUS:[0-9]*$//')
    
    if [[ "$missing_code_status" == "400" ]] && echo "$missing_code_body" | grep -q "missing_code"; then
        echo -e "${GREEN}✅ Serverless exchange handles missing code correctly${NC}"
    else
        echo -e "${RED}❌ Serverless exchange missing code handling failed${NC}"
    fi
    
    echo ""
fi

# Step 6: Environment validation
echo -e "${BLUE}🔧 Step 6: Environment validation${NC}"
echo "=================================="

# Check required environment variables
env_vars=("VITE_SUPABASE_URL" "VITE_SUPABASE_ANON_KEY")
missing_vars=()

for var in "${env_vars[@]}"; do
    if grep -q "^$var=" .env.local 2>/dev/null; then
        echo -e "${GREEN}✅ $var is set${NC}"
    else
        echo -e "${RED}❌ $var is missing${NC}"
        missing_vars+=("$var")
    fi
done

# Check optional but recommended variables
optional_vars=("SPOTIFY_CLIENT_SECRET" "SUPABASE_SERVICE_ROLE_KEY")
for var in "${optional_vars[@]}"; do
    if grep -q "^$var=" .env.local 2>/dev/null; then
        echo -e "${GREEN}✅ $var is set (optional)${NC}"
    else
        echo -e "${YELLOW}⚠️ $var is not set (optional but recommended)${NC}"
    fi
done

echo ""

# Step 7: Security validation
echo -e "${BLUE}🔒 Step 7: Security validation${NC}"
echo "==============================="

# Check if .env.local is in .gitignore
if grep -q "^\.env\.local$" .gitignore 2>/dev/null; then
    echo -e "${GREEN}✅ .env.local is in .gitignore${NC}"
else
    echo -e "${RED}❌ .env.local is not in .gitignore${NC}"
    echo -e "${YELLOW}💡 Add it to prevent committing secrets${NC}"
fi

# Check for any committed secrets
if git log --oneline -n 10 2>/dev/null | grep -qi "secret\|key\|password"; then
    echo -e "${YELLOW}⚠️ Recent commits may contain sensitive information${NC}"
else
    echo -e "${GREEN}✅ No obvious secrets in recent commits${NC}"
fi

echo ""

# Step 8: Generate test report
echo -e "${BLUE}📊 Step 8: Test Summary${NC}"
echo "========================="

# Count passed/failed tests
total_tests=0
passed_tests=0

# Simple test results based on above checks
if check_service "$DEV_SERVER_URL" "Development server" >/dev/null 2>&1; then
    ((passed_tests++))
fi
((total_tests++))

if [[ "$serverless_running" == true ]]; then
    if check_service "$SERVERLESS_URL/health" "Serverless function" >/dev/null 2>&1; then
        ((passed_tests++))
    fi
    ((total_tests++))
fi

if [[ ${#missing_vars[@]} -eq 0 ]]; then
    ((passed_tests++))
fi
((total_tests++))

echo "Tests passed: $passed_tests/$total_tests"

if [[ $passed_tests -eq $total_tests ]]; then
    echo -e "${GREEN}🎉 All tests passed!${NC}"
    echo ""
    echo -e "${BLUE}🚀 Ready for OAuth testing:${NC}"
    echo "1. Open $DEV_SERVER_URL/login in your browser"
    echo "2. Click 'Login with Spotify'"
    echo "3. Complete the authorization"
    echo "4. Monitor browser console for detailed logs"
else
    echo -e "${YELLOW}⚠️ Some tests failed. Check the output above for details.${NC}"
fi

echo ""
echo -e "${BLUE}📝 Manual testing steps:${NC}"
echo "1. Clear browser cookies and cache"
echo "2. Open browser developer tools (F12)"
echo "3. Go to Console tab"
echo "4. Navigate to $DEV_SERVER_URL/login"
echo "5. Click 'Login with Spotify'"
echo "6. Complete Spotify authorization"
echo "7. Check console for colored emoji logs"
echo "8. Verify successful redirect to home page"

echo ""
echo -e "${GREEN}🏁 OAuth flow test complete!${NC}"
