const https = require('https');
const { URL } = require('url');

async function testEndpoint(url, endpoint, expectedStatus = 200) {
    return new Promise((resolve, reject) => {
        const testUrl = new URL(endpoint, url);
        
        console.log(`🔍 Testing ${testUrl.toString()}`);
        
        const req = https.get(testUrl.toString(), (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                try {
                    const jsonData = JSON.parse(data);
                    console.log(`✅ ${endpoint} - Status: ${res.statusCode}`);
                    console.log(`📊 Response: ${JSON.stringify(jsonData, null, 2).substring(0, 200)}...`);
                    
                    if (res.statusCode === expectedStatus) {
                        resolve({ success: true, statusCode: res.statusCode, data: jsonData });
                    } else {
                        resolve({ success: false, statusCode: res.statusCode, data: jsonData });
                    }
                } catch (error) {
                    console.log(`⚠️ ${endpoint} - Non-JSON response: ${data.substring(0, 100)}...`);
                    resolve({ success: res.statusCode === expectedStatus, statusCode: res.statusCode, data });
                }
            });
        });
        
        req.on('error', (error) => {
            console.error(`❌ ${endpoint} - Error: ${error.message}`);
            reject(error);
        });
        
        req.setTimeout(15000, () => {
            req.destroy();
            reject(new Error(`Timeout for ${endpoint}`));
        });
    });
}

async function testRedshiftConnection(url) {
    console.log('🔍 Testing Redshift connectivity through Lambda...');
    
    try {
        const result = await testEndpoint(url, '/redshift');
        
        if (result.success) {
            console.log('✅ Redshift connection successful');
            console.log(`📊 Rows returned: ${result.data.rowCount || 0}`);
            console.log(`📊 Columns: ${result.data.columns ? result.data.columns.length : 0}`);
        } else {
            console.log('⚠️ Redshift connection test completed with warnings');
        }
        
        return result;
        
    } catch (error) {
        console.error('❌ Redshift connection test failed:', error.message);
        throw error;
    }
}

async function runAllTests() {
    const apiUrl = process.env.REACT_APP_API_URL;
    
    if (!apiUrl) {
        console.error('❌ REACT_APP_API_URL not set');
        process.exit(1);
    }
    
    console.log('🧪 Starting endpoint tests...');
    
    const endpoints = [
        { path: '/hello', expectedStatus: 200 },
        { path: '/health', expectedStatus: 200 },
        { path: '/redshift', expectedStatus: 200 }
    ];
    
    const results = [];
    
    for (const endpoint of endpoints) {
        try {
            const result = await testEndpoint(apiUrl, endpoint.path, endpoint.expectedStatus);
            results.push({ endpoint: endpoint.path, ...result });
        } catch (error) {
            console.error(`❌ Test failed for ${endpoint.path}:`, error.message);
            results.push({ endpoint: endpoint.path, success: false, error: error.message });
        }
    }
    
    // Summary
    console.log('\n📊 Test Results Summary:');
    const passed = results.filter(r => r.success).length;
    const total = results.length;
    
    console.log(`✅ Passed: ${passed}/${total}`);
    
    if (passed < total) {
        console.log('⚠️ Some tests failed');
        process.exit(1);
    } else {
        console.log('🎉 All tests passed!');
    }
}

if (require.main === module) {
    runAllTests();
}

module.exports = { testEndpoint, testRedshiftConnection, runAllTests }; 