const fs = require('fs');
const path = require('path');

function findApiGatewayUrl() {
    console.log('🔍 Looking for API Gateway URL...\n');
    
    // Check common locations for API Gateway URL
    const possibleLocations = [
        '.env',
        'amplify/backend/aws-exports.js',
        'src/aws-exports.js',
        'public/config.js'
    ];
    
    for (const location of possibleLocations) {
        if (fs.existsSync(location)) {
            console.log(`📁 Found file: ${location}`);
            const content = fs.readFileSync(location, 'utf8');
            
            // Look for API Gateway URL patterns
            const urlPatterns = [
                /https:\/\/[a-zA-Z0-9]+\.execute-api\.us-east-1\.amazonaws\.com\/prod/g,
                /API_GATEWAY_URL=([^\s]+)/g,
                /"aws_cloud_logic_custom":\s*\[[^\]]*"endpoint":\s*"([^"]+)"/g
            ];
            
            for (const pattern of urlPatterns) {
                const matches = content.match(pattern);
                if (matches) {
                    console.log(`✅ Found API Gateway URL: ${matches[0]}`);
                    return matches[0];
                }
            }
            
            console.log(`   Content preview: ${content.substring(0, 200)}...`);
        } else {
            console.log(`❌ File not found: ${location}`);
        }
    }
    
    // Check if there's a recent deployment log
    console.log('\n🔍 Checking for deployment logs...');
    const logFiles = [
        'amplify/logs/amplify-cli-*.log',
        'amplify/logs/*.log'
    ];
    
    // Try to construct URL from common patterns
    console.log('\n💡 Common API Gateway URL patterns:');
    console.log('   https://[api-id].execute-api.us-east-1.amazonaws.com/prod');
    console.log('   https://[api-id].execute-api.us-east-1.amazonaws.com/staging');
    
    return null;
}

function testEndpoint(baseUrl, endpoint = '/redshift') {
    console.log(`\n🧪 Testing endpoint: ${baseUrl}${endpoint}`);
    
    // Use fetch if available (Node 18+)
    if (typeof fetch !== 'undefined') {
        return fetch(`${baseUrl}${endpoint}`)
            .then(response => {
                console.log(`✅ Status: ${response.status}`);
                return response.json();
            })
            .then(data => {
                console.log(`✅ Response:`, JSON.stringify(data, null, 2));
                return data;
            })
            .catch(error => {
                console.error(`❌ Error: ${error.message}`);
                return null;
            });
    } else {
        console.log('⚠️ Fetch not available, install node-fetch or use Node 18+');
        return null;
    }
}

function main() {
    console.log('🔧 API Gateway URL Finder and Tester');
    console.log('=====================================\n');
    
    const apiUrl = findApiGatewayUrl();
    
    if (apiUrl) {
        console.log(`\n🎯 Using API URL: ${apiUrl}`);
        
        // Test the /redshift endpoint
        testEndpoint(apiUrl, '/redshift');
        
        // Test other endpoints
        setTimeout(() => {
            console.log('\n🔍 Testing other endpoints...');
            ['/hello', '/health', '/data-status'].forEach(endpoint => {
                setTimeout(() => testEndpoint(apiUrl, endpoint), 1000);
            });
        }, 2000);
        
    } else {
        console.log('\n❌ Could not find API Gateway URL');
        console.log('\n💡 To find the correct URL:');
        console.log('   1. Go to AWS Console → API Gateway');
        console.log('   2. Look for "dataengineeringapi"');
        console.log('   3. Copy the Invoke URL');
        console.log('   4. Test it manually in your browser or with curl');
        
        console.log('\n💡 Example curl command:');
        console.log('   curl https://[api-id].execute-api.us-east-1.amazonaws.com/prod/redshift');
    }
}

if (require.main === module) {
    main();
}

module.exports = { findApiGatewayUrl, testEndpoint }; 