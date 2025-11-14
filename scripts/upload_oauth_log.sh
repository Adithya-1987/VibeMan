#!/bin/bash

# OAuth Debug Log Collection Script
# Collects all relevant OAuth debugging information for support

set -euo pipefail

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}📊 OAuth Debug Log Collection${NC}"
echo "=================================="
echo ""

# Create logs directory if it doesn't exist
mkdir -p logs

# Generate timestamp for log files
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
LOG_FILE="logs/oauth-diagnostics-${TIMESTAMP}.log"

echo -e "${YELLOW}📁 Collecting debug information...${NC}"
echo ""

# Start collecting information
{
    echo "VibeMan OAuth Diagnostics"
    echo "=========================="
    echo "Generated: $(date)"
    echo "Timestamp: ${TIMESTAMP}"
    echo ""
    
    echo "🌐 Environment Information:"
    echo "---------------------------"
    echo "Node.js version: $(node --version 2>/dev/null || echo 'Not installed')"
    echo "npm version: $(npm --version 2>/dev/null || echo 'Not installed')"
    echo "OS: $(uname -s) $(uname -r)"
    echo "Shell: $SHELL"
    echo "Current directory: $(pwd)"
    echo ""
    
    echo "🔧 Configuration:"
    echo "-----------------"
    echo "VITE_SUPABASE_URL: ${VITE_SUPABASE_URL:-'Not set'}"
    echo "VITE_SPOTIFY_CLIENT_ID: ${VITE_SPOTIFY_CLIENT_ID:-'Not set'}"
    echo "SPOTIFY_CLIENT_SECRET: ${SPOTIFY_CLIENT_SECRET:+'Set'}${SPOTIFY_CLIENT_SECRET:-'Not set'}"
    echo "SUPABASE_SERVICE_ROLE_KEY: ${SUPABASE_SERVICE_ROLE_KEY:+'Set'}${SUPABASE_SERVICE_ROLE_KEY:-'Not set'}"
    echo ""
    
    echo "📦 Package Information:"
    echo "-----------------------"
    if [ -f "package.json" ]; then
        echo "React version: $(jq -r '.dependencies.react // "Not found"' package.json 2>/dev/null || echo 'Parse error')"
        echo "Supabase version: $(jq -r '.dependencies["@supabase/supabase-js"] // "Not found"' package.json 2>/dev/null || echo 'Parse error')"
        echo "Vite version: $(jq -r '.dependencies.vite // "Not found"' package.json 2>/dev/null || echo 'Parse error')"
    else
        echo "package.json not found"
    fi
    echo ""
    
    echo "🌍 Network Connectivity:"
    echo "------------------------"
    echo "Spotify API connectivity:"
    if curl -s --max-time 5 "https://accounts.spotify.com/api/token" > /dev/null; then
        echo "  ✅ Spotify API reachable"
    else
        echo "  ❌ Spotify API not reachable"
    fi
    
    echo "Supabase connectivity:"
    if curl -s --max-time 5 "${VITE_SUPABASE_URL:-https://kgikuwpfwzlzvwrtxxyj.supabase.co}/rest/v1/" > /dev/null; then
        echo "  ✅ Supabase API reachable"
    else
        echo "  ❌ Supabase API not reachable"
    fi
    echo ""
    
    echo "🔍 Recent Browser Console Logs:"
    echo "------------------------------"
    echo "Note: This requires manual copy-paste from browser console"
    echo "Please open browser dev tools (F12), attempt OAuth flow, then copy console output"
    echo ""
    
    echo "📱 localStorage Debug Information:"
    echo "-----------------------------------"
    echo "Check browser localStorage for 'oauth_debug_log' key:"
    echo "1. Open browser dev tools (F12)"
    echo "2. Go to Application/Storage tab"
    echo "3. Find localStorage → oauth_debug_log"
    echo "4. Copy the contents here:"
    echo ""
    
} > "$LOG_FILE"

# Check if serverless function is running
echo -e "${YELLOW}🔍 Checking serverless function status...${NC}"
if curl -s --max-time 5 "http://localhost:3001/health" > /dev/null 2>&1; then
    {
        echo "🚀 Serverless Function Status:"
        echo "------------------------------"
        echo "✅ Serverless function is running on port 3001"
        
        echo "Health check response:"
        curl -s "http://localhost:3001/health" 2>/dev/null || echo "Failed to get health status"
        echo ""
    } >> "$LOG_FILE"
else
    {
        echo "🚀 Serverless Function Status:"
        echo "------------------------------"
        echo "❌ Serverless function not running on port 3001"
        echo "Start it with: cd api && npm run dev"
        echo ""
    } >> "$LOG_FILE"
fi

# Run Spotify diagnostic if secret is available
if [ -n "${SPOTIFY_CLIENT_SECRET:-}" ]; then
    echo -e "${YELLOW}🎵 Running Spotify OAuth diagnostics...${NC}"
    {
        echo "🎵 Spotify OAuth Diagnostics:"
        echo "-----------------------------"
        ./scripts/spotify_token_check.sh 2>&1 || echo "Diagnostic script failed"
        echo ""
    } >> "$LOG_FILE"
else
    {
        echo "🎵 Spotify OAuth Diagnostics:"
        echo "-----------------------------"
        echo "⚠️ SPOTIFY_CLIENT_SECRET not set, skipping Spotify diagnostics"
        echo "Run with: export SPOTIFY_CLIENT_SECRET='your-secret'"
        echo ""
    } >> "$LOG_FILE"
fi

# Add instructions for manual information
{
    echo "📝 Manual Information to Collect:"
    echo "---------------------------------"
    echo "Please provide the following information:"
    echo ""
    echo "1. Browser Console Output:"
    echo "   - Open browser dev tools (F12)"
    echo "   - Go to Console tab"
    echo "   - Attempt OAuth flow"
    echo "   - Copy all output (especially colored emoji logs)"
    echo ""
    echo "2. Network Tab Requests:"
    echo "   - Go to Network tab in dev tools"
    echo "   - Attempt OAuth flow"
    echo "   - Look for failed requests (red status codes)"
    echo "   - Copy request/response details"
    echo ""
    echo "3. Supabase Auth Logs:"
    echo "   - Go to Supabase Dashboard"
    echo "   - Project Settings → Logs → Auth"
    echo "   - Filter for recent errors"
    echo "   - Copy relevant log entries"
    echo ""
    echo "4. Error Screenshot:"
    echo "   - Take screenshot of error page"
    echo "   - Include browser console if visible"
    echo ""
    
    echo "🔧 Quick Troubleshooting Steps:"
    echo "------------------------------"
    echo "Before sending this log, try these quick fixes:"
    echo "1. Clear browser cookies and cache"
    echo "2. Try in incognito/private window"
    echo "3. Wait 2-3 minutes and retry"
    echo "4. Check Spotify Developer Dashboard redirect URIs"
    echo "5. Verify Supabase Authentication → Providers → Spotify"
    echo ""
    
    echo "📧 How to Use This Information:"
    echo "------------------------------"
    echo "1. Save this log file"
    echo "2. Add the manual information collected above"
    echo "3. Send to support or include in GitHub issue"
    echo "4. Do NOT include actual secrets (client_secret, service_role_key)"
    echo ""
    
} >> "$LOG_FILE"

# Display summary
echo -e "${GREEN}✅ Debug information collected!${NC}"
echo ""
echo -e "${BLUE}📄 Log file created:${NC}"
echo "  $LOG_FILE"
echo ""
echo -e "${YELLOW}📝 Next steps:${NC}"
echo "1. Add manual information from browser console"
echo "2. Include network request details"
echo "3. Add Supabase auth logs if available"
echo "4. Send the complete file for support"
echo ""
echo -e "${BLUE}📊 Log file contents:${NC}"
echo "================================"
cat "$LOG_FILE"
echo ""
echo -e "${GREEN}🏁 Collection complete!${NC}"
