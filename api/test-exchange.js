// Test script for the Spotify OAuth Exchange serverless function

const fetch = require('node-fetch');

const BASE_URL = process.env.BASE_URL || 'http://localhost:3001';

async function testHealthEndpoint() {
    console.log('🏥 Testing health endpoint...');
    try {
        const response = await fetch(`${BASE_URL}/health`);
        const data = await response.json();
        
        if (response.ok) {
            console.log('✅ Health check passed:', data);
            return true;
        } else {
            console.log('❌ Health check failed:', response.status, data);
            return false;
        }
    } catch (error) {
        console.log('❌ Health check error:', error.message);
        return false;
    }
}

async function testExchangeEndpoint() {
    console.log('🔄 Testing exchange endpoint...');
    
    // Test with invalid code (should fail gracefully)
    try {
        const response = await fetch(`${BASE_URL}/exchange`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                code: 'invalid_test_code',
                state: 'test_state'
            })
        });
        
        const data = await response.json();
        
        if (response.status === 400 && data.error === 'token_exchange_failed') {
            console.log('✅ Exchange endpoint handles invalid codes correctly');
            return true;
        } else {
            console.log('⚠️ Exchange endpoint unexpected response:', response.status, data);
            return false;
        }
    } catch (error) {
        console.log('❌ Exchange endpoint error:', error.message);
        return false;
    }
}

async function testMissingCode() {
    console.log('🔍 Testing missing code handling...');
    
    try {
        const response = await fetch(`${BASE_URL}/exchange`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({})
        });
        
        const data = await response.json();
        
        if (response.status === 400 && data.error === 'missing_code') {
            console.log('✅ Missing code handled correctly');
            return true;
        } else {
            console.log('❌ Missing code not handled correctly:', response.status, data);
            return false;
        }
    } catch (error) {
        console.log('❌ Missing code test error:', error.message);
        return false;
    }
}

async function runTests() {
    console.log('🧪 Running Spotify OAuth Exchange Tests');
    console.log('==========================================');
    console.log(`Base URL: ${BASE_URL}`);
    console.log('');
    
    const healthPassed = await testHealthEndpoint();
    const exchangeHandled = await testExchangeEndpoint();
    const missingCodeHandled = await testMissingCode();
    
    console.log('');
    console.log('📊 Test Results:');
    console.log('  Health Check:', healthPassed ? '✅ PASS' : '❌ FAIL');
    console.log('  Exchange Error Handling:', exchangeHandled ? '✅ PASS' : '❌ FAIL');
    console.log('  Missing Code Handling:', missingCodeHandled ? '✅ PASS' : '❌ FAIL');
    
    const allPassed = healthPassed && exchangeHandled && missingCodeHandled;
    
    console.log('');
    console.log(allPassed ? '🎉 All tests passed!' : '❌ Some tests failed');
    
    if (allPassed) {
        console.log('');
        console.log('🚀 Serverless function is ready for deployment!');
        console.log('');
        console.log('📝 Next steps:');
        console.log('  1. Set environment variables:');
        console.log('     - SPOTIFY_CLIENT_SECRET');
        console.log('     - SUPABASE_SERVICE_ROLE_KEY (optional)');
        console.log('  2. Deploy to your preferred serverless platform');
        console.log('  3. Update callback URL in your app if needed');
    }
    
    process.exit(allPassed ? 0 : 1);
}

// Run tests if this script is executed directly
if (require.main === module) {
    runTests().catch(error => {
        console.error('❌ Test runner error:', error);
        process.exit(1);
    });
}

module.exports = {
    testHealthEndpoint,
    testExchangeEndpoint,
    testMissingCode,
    runTests
};
