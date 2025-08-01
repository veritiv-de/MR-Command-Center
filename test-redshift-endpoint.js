const axios = require('axios');

async function testRedshiftEndpoint() {
    console.log('🧪 Testing /redshift endpoint...');
    
    try {
        // Get API Gateway URL from environment or construct it
        const apiUrl = process.env.API_GATEWAY_URL || 'https://d3o1sentbybjmw.execute-api.us-east-1.amazonaws.com/prod';
        
        console.log(`🔍 Testing API URL: ${apiUrl}/redshift`);
        
        // Test the /redshift endpoint
        const startTime = Date.now();
        const response = await axios.get(`${apiUrl}/redshift`, {
            timeout: 10000,
            headers: {
                'Content-Type': 'application/json'
            }
        });
        const endTime = Date.now();
        const responseTime = endTime - startTime;
        
        console.log('✅ /redshift endpoint test successful!');
        console.log(`📊 Response Status: ${response.status}`);
        console.log(`📊 Response Time: ${responseTime}ms`);
        console.log(`📊 Response Headers:`, response.headers);
        console.log(`📊 Response Data:`, JSON.stringify(response.data, null, 2));
        
        // Check if it's returning the expected Lambda test data
        if (Array.isArray(response.data) && response.data.length > 0) {
            const firstItem = response.data[0];
            if (firstItem.tableName === 'acquisition.arjay_sales' && firstItem.notes === 'Test data from Lambda') {
                console.log('✅ Confirmed: Response is from the correct Lambda function (test data)');
            } else {
                console.log('⚠️ Response format matches expected structure but may not be from test Lambda');
            }
        } else {
            console.log('⚠️ Response is not in expected array format');
        }
        
    } catch (error) {
        console.error('❌ /redshift endpoint test failed:');
        console.error(`   Error: ${error.message}`);
        
        if (error.response) {
            console.error(`   Status: ${error.response.status}`);
            console.error(`   Status Text: ${error.response.statusText}`);
            console.error(`   Response Data:`, error.response.data);
            console.error(`   Response Headers:`, error.response.headers);
        } else if (error.request) {
            console.error(`   Request Error: ${error.request}`);
        }
        
        // Additional debugging
        console.log('\n🔍 Debugging information:');
        console.log(`   API URL: ${process.env.API_GATEWAY_URL || 'Not set'}`);
        console.log(`   Node version: ${process.version}`);
        console.log(`   Platform: ${process.platform}`);
    }
}

async function testAllEndpoints() {
    console.log('🧪 Testing all API endpoints...\n');
    
    const apiUrl = process.env.API_GATEWAY_URL || 'https://d3o1sentbybjmw.execute-api.us-east-1.amazonaws.com/prod';
    const endpoints = ['/hello', '/health', '/redshift', '/data-status', '/config'];
    
    for (const endpoint of endpoints) {
        console.log(`🔍 Testing ${endpoint}...`);
        try {
            const startTime = Date.now();
            const response = await axios.get(`${apiUrl}${endpoint}`, {
                timeout: 5000,
                headers: {
                    'Content-Type': 'application/json'
                }
            });
            const endTime = Date.now();
            const responseTime = endTime - startTime;
            
            console.log(`✅ ${endpoint}: ${response.status} (${responseTime}ms)`);
            if (endpoint === '/redshift') {
                console.log(`   Data: ${JSON.stringify(response.data).substring(0, 100)}...`);
            }
        } catch (error) {
            console.log(`❌ ${endpoint}: ${error.response?.status || 'ERROR'} - ${error.message}`);
        }
        console.log('');
    }
}

// Main execution
async function main() {
    console.log('🔧 API Gateway Endpoint Tester');
    console.log('==============================\n');
    
    const testType = process.argv[2] || 'redshift';
    
    if (testType === 'all') {
        await testAllEndpoints();
    } else {
        await testRedshiftEndpoint();
    }
    
    console.log('\n🎉 Testing completed!');
}

if (require.main === module) {
    main().catch(console.error);
}

module.exports = { testRedshiftEndpoint, testAllEndpoints }; 