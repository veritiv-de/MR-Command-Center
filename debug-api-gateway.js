const https = require('https');

function testApiEndpoint(apiUrl) {
    console.log(`🧪 Testing API endpoint: ${apiUrl}`);
    
    return new Promise((resolve, reject) => {
        const req = https.get(apiUrl, (res) => {
            console.log(`📊 Status: ${res.statusCode}`);
            console.log(`📊 Headers:`, res.headers);
            
            let data = '';
            res.on('data', (chunk) => {
                data += chunk;
            });
            
            res.on('end', () => {
                try {
                    const jsonData = JSON.parse(data);
                    console.log(`✅ Response:`, JSON.stringify(jsonData, null, 2));
                    resolve(jsonData);
                } catch (error) {
                    console.log(`📄 Raw response: ${data}`);
                    resolve(data);
                }
            });
        });
        
        req.on('error', (error) => {
            console.error(`❌ Error: ${error.message}`);
            reject(error);
        });
        
        req.setTimeout(10000, () => {
            req.destroy();
            reject(new Error('Request timeout'));
        });
    });
}

async function debugApiGateway(baseUrl) {
    console.log('🔧 API Gateway Debug Tool');
    console.log('=========================\n');
    
    if (!baseUrl) {
        console.log('❌ Please provide the base API Gateway URL');
        console.log('💡 Usage: node debug-api-gateway.js https://[api-id].execute-api.us-east-1.amazonaws.com/prod');
        return;
    }
    
    console.log(`🔍 Testing base URL: ${baseUrl}`);
    
    // Test the base URL first
    try {
        await testApiEndpoint(baseUrl);
    } catch (error) {
        console.log(`❌ Base URL failed: ${error.message}`);
    }
    
    // Test common endpoint patterns
    const endpoints = [
        '/',
        '/hello',
        '/health',
        '/redshift',
        '/data-status',
        '/config',
        '/prod/redshift',
        '/staging/redshift',
        '/v1/redshift',
        '/api/redshift'
    ];
    
    console.log('\n🔍 Testing different endpoint patterns...');
    
    for (const endpoint of endpoints) {
        const fullUrl = `${baseUrl}${endpoint}`;
        console.log(`\n--- Testing: ${fullUrl} ---`);
        
        try {
            await testApiEndpoint(fullUrl);
        } catch (error) {
            console.log(`❌ Failed: ${error.message}`);
        }
        
        // Small delay between requests
        await new Promise(resolve => setTimeout(resolve, 500));
    }
    
    console.log('\n💡 Debugging Tips:');
    console.log('1. Check if the API Gateway was deployed successfully');
    console.log('2. Verify the stage name (prod, staging, etc.)');
    console.log('3. Check if the Lambda function is properly integrated');
    console.log('4. Look for CORS configuration issues');
}

function main() {
    const baseUrl = process.argv[2];
    debugApiGateway(baseUrl);
}

if (require.main === module) {
    main();
}

module.exports = { debugApiGateway, testApiEndpoint }; 