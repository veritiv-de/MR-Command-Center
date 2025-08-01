const axios = require('axios');

// Test script to verify API endpoints
async function testEndpoints() {
    // You'll need to replace this with your actual API Gateway URL
    const baseURL = process.env.API_URL || 'https://your-api-gateway-url.execute-api.us-east-1.amazonaws.com/prod';
    
    console.log('🧪 Testing API Endpoints...');
    console.log(`Base URL: ${baseURL}`);
    
    const endpoints = [
        '/hello',
        '/health', 
        '/redshift',
        '/data-status',
        '/config'
    ];
    
    for (const endpoint of endpoints) {
        try {
            console.log(`\n📡 Testing ${endpoint}...`);
            const response = await axios.get(`${baseURL}${endpoint}`, {
                timeout: 10000
            });
            
            console.log(`✅ ${endpoint} - Status: ${response.status}`);
            console.log(`📄 Response:`, JSON.stringify(response.data, null, 2));
            
        } catch (error) {
            console.log(`❌ ${endpoint} - Error: ${error.message}`);
            if (error.response) {
                console.log(`   Status: ${error.response.status}`);
                console.log(`   Data:`, JSON.stringify(error.response.data, null, 2));
            }
        }
    }
}

// Run the test
testEndpoints().catch(console.error); 