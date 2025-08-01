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
                    
                    // Check if it's from our Lambda function
                    if (Array.isArray(jsonData) && jsonData.length > 0) {
                        const firstItem = jsonData[0];
                        if (firstItem.notes === 'Test data from Lambda') {
                            console.log('✅ Confirmed: Response is from the correct Lambda function!');
                        } else {
                            console.log('⚠️ Response format matches but may not be from test Lambda');
                        }
                    }
                    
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

function main() {
    console.log('🔧 Manual API Gateway Tester');
    console.log('============================\n');
    
    // Get API URL from command line argument
    const apiUrl = process.argv[2];
    
    if (!apiUrl) {
        console.log('❌ Please provide the API Gateway URL as an argument');
        console.log('\n💡 Usage:');
        console.log('   node test-api-manual.js https://[api-id].execute-api.us-east-1.amazonaws.com/prod/redshift');
        console.log('\n💡 To find the API Gateway URL:');
        console.log('   1. Go to AWS Console → API Gateway');
        console.log('   2. Look for "dataengineeringapi"');
        console.log('   3. Copy the Invoke URL');
        return;
    }
    
    // Test the provided URL
    testApiEndpoint(apiUrl)
        .then(() => {
            console.log('\n🎉 Test completed!');
        })
        .catch((error) => {
            console.error('\n💥 Test failed:', error.message);
        });
}

if (require.main === module) {
    main();
}

module.exports = { testApiEndpoint }; 