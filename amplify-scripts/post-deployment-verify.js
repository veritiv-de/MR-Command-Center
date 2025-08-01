const { getApiGatewayUrl } = require('./extract-api-url');
const { testEndpoint } = require('./test-endpoints');
const { getRecentErrors } = require('./logging-utils');

async function postDeploymentVerification() {
    console.log('🚀 Starting post-deployment verification...');
    
    try {
        // 1. Extract API Gateway URL
        console.log('📋 Step 1: Extracting API Gateway URL...');
        const apiUrl = await getApiGatewayUrl();
        console.log(`✅ API URL: ${apiUrl}`);
        
        // 2. Test all endpoints
        console.log('📋 Step 2: Testing API endpoints...');
        const endpoints = ['/hello', '/health', '/redshift'];
        
        for (const endpoint of endpoints) {
            try {
                await testEndpoint(apiUrl, endpoint);
                console.log(`✅ ${endpoint} endpoint verified`);
            } catch (error) {
                console.error(`❌ ${endpoint} endpoint failed:`, error.message);
                throw error;
            }
        }
        
        // 3. Check for recent errors
        console.log('📋 Step 3: Checking for recent errors...');
        const functionName = 'dataEngineering-main'; // Adjust based on your function name
        const errors = await getRecentErrors(functionName, 0.5); // Last 30 minutes
        
        if (errors.length > 0) {
            console.warn(`⚠️ Found ${errors.length} recent errors`);
        } else {
            console.log('✅ No recent errors found');
        }
        
        // 4. Update environment variables
        console.log('📋 Step 4: Updating environment variables...');
        process.env.REACT_APP_API_URL = apiUrl;
        
        console.log('🎉 Post-deployment verification completed successfully');
        
        // Return success status
        return {
            success: true,
            apiUrl,
            endpointsTested: endpoints.length,
            recentErrors: errors.length
        };
        
    } catch (error) {
        console.error('💥 Post-deployment verification failed:', error.message);
        return {
            success: false,
            error: error.message
        };
    }
}

if (require.main === module) {
    postDeploymentVerification().then(result => {
        if (!result.success) {
            process.exit(1);
        }
    });
}

module.exports = { postDeploymentVerification }; 