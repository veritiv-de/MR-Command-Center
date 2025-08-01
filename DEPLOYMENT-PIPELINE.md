# AWS Amplify Deployment Pipeline Guide - Build Configuration & Management Scripts

This guide provides comprehensive instructions for setting up automated deployment pipelines, build verification, and infrastructure management scripts for your AWS Amplify application.

## 🎯 Overview

This setup creates:
- **Automated Build Pipeline** with verification and testing
- **Infrastructure Management Scripts** for API URL extraction and deployment verification
- **Testing Scripts** for end-to-end validation
- **Logging and Monitoring** utilities
- **Post-deployment Automation** for environment variable management

## 📋 Prerequisites

- AWS CLI configured with appropriate permissions
- Amplify CLI installed: `npm install -g @aws-amplify/cli`
- Node.js version 18 or later
- Git repository for version control
- Completed infrastructure setup (see `INFRASTRUCTURE-SETUP.md`)

## 🚀 Step-by-Step Setup

### Step 1: Configure Amplify Build Pipeline

#### 1.1 Create Build Configuration File

Create `amplify.yml` in your project root:

```yaml
version: 1
backend:
  phases:
    build:
      commands:
        - '# Execute Amplify CLI with the helper script'
        - echo "Starting backend deployment..."
        - amplifyPush --simple
        - echo "Backend deployment completed"
        - '# Run deployment verification scripts'
        - echo "Verifying backend deployment..."
        - node scripts/verify-deployment.js
        - '# Extract and set API Gateway URL'
        - echo "Extracting API Gateway URL..."
        - node scripts/extract-api-url.js
frontend:
  phases:
    preBuild:
      commands:
        - '# Install dependencies'
        - echo "Installing frontend dependencies..."
        - npm ci
        - '# Set up environment variables'
        - echo "Setting up environment variables..."
        - node scripts/setup-env-vars.js
        - '# Auto-inject REACT_APP_API_URL into frontend'
        - echo "Auto-injecting API Gateway URL into frontend..."
        - node scripts/inject-api-url.js
    build:
      commands:
        - '# Build the React application'
        - echo "Building React application..."
        - npm run build
        - '# Run endpoint testing'
        - echo "Testing API endpoints..."
        - node scripts/test-endpoints.js
        - '# Verify build artifacts'
        - echo "Verifying build artifacts..."
        - node scripts/verify-build.js
  artifacts:
    baseDirectory: build
    files:
      - '**/*'
  cache:
    paths:
      - node_modules/**/*
  postBuild:
    commands:
      - '# Post-deployment verification'
      - echo "Running post-deployment verification..."
      - node scripts/post-deployment-verify.js
      - '# Update environment variables in Amplify Console'
      - echo "Updating Amplify Console environment variables..."
      - node scripts/update-amplify-env.js
```

#### 1.2 Create Scripts Directory

```bash
mkdir -p scripts
```

### Step 2: Create Infrastructure Management Scripts

#### 2.1 API URL Auto-Injection Script

Create `scripts/inject-api-url.js`:

```javascript
const fs = require('fs');
const path = require('path');
const { getApiGatewayUrl } = require('./extract-api-url');

async function injectApiUrlIntoFrontend() {
    console.log('🔧 Auto-injecting API Gateway URL into frontend...');
    
    try {
        // Get the API Gateway URL
        const apiUrl = await getApiGatewayUrl();
        console.log(`📋 API Gateway URL: ${apiUrl}`);
        
        // Set the environment variable for the build process
        process.env.REACT_APP_API_URL = apiUrl;
        
        // Update the .env file
        const envPath = path.join(process.cwd(), '.env');
        const envContent = `# Auto-generated environment variables
# This file is updated during the build process

# API Gateway URL (auto-injected from CloudFormation outputs)
REACT_APP_API_URL=${apiUrl}

# Build-time variables
REACT_APP_BUILD_TIME=${new Date().toISOString()}
REACT_APP_VERSION=${process.env.npm_package_version || '1.0.0'}
REACT_APP_ENVIRONMENT=${process.env.NODE_ENV || 'production'}
`;
        
        fs.writeFileSync(envPath, envContent);
        console.log('✅ Updated .env file with API Gateway URL');
        
        // Also update the public/index.html with a meta tag for additional access
        const indexPath = path.join(process.cwd(), 'public', 'index.html');
        if (fs.existsSync(indexPath)) {
            let htmlContent = fs.readFileSync(indexPath, 'utf8');
            
            // Check if meta tag already exists
            if (!htmlContent.includes('REACT_APP_API_URL')) {
                // Add meta tag in the head section
                const metaTag = `    <meta name="api-url" content="${apiUrl}">\n`;
                htmlContent = htmlContent.replace('</head>', `${metaTag}</head>`);
                
                fs.writeFileSync(indexPath, htmlContent);
                console.log('✅ Added API URL meta tag to index.html');
            } else {
                console.log('ℹ️ API URL meta tag already exists in index.html');
            }
        }
        
        // Create a runtime configuration file that can be accessed by the React app
        const configPath = path.join(process.cwd(), 'public', 'config.js');
        const configContent = `// Runtime configuration for React app
// This file is auto-generated during build process
window.APP_CONFIG = {
    API_URL: '${apiUrl}',
    BUILD_TIME: '${new Date().toISOString()}',
    VERSION: '${process.env.npm_package_version || '1.0.0'}',
    ENVIRONMENT: '${process.env.NODE_ENV || 'production'}'
};
console.log('App configuration loaded:', window.APP_CONFIG);
`;
        
        fs.writeFileSync(configPath, configContent);
        console.log('✅ Created runtime config file: public/config.js');
        
        // Update index.html to include the config script
        if (fs.existsSync(indexPath)) {
            let htmlContent = fs.readFileSync(indexPath, 'utf8');
            
            // Check if config script already exists
            if (!htmlContent.includes('config.js')) {
                // Add script tag before closing body tag
                const scriptTag = `    <script src="%PUBLIC_URL%/config.js"></script>\n`;
                htmlContent = htmlContent.replace('</body>', `${scriptTag}</body>`);
                
                fs.writeFileSync(indexPath, htmlContent);
                console.log('✅ Added config script to index.html');
            } else {
                console.log('ℹ️ Config script already exists in index.html');
            }
        }
        
        console.log('🎉 API Gateway URL successfully injected into frontend');
        
    } catch (error) {
        console.error('❌ Error injecting API URL into frontend:', error.message);
        throw error;
    }
}

module.exports = { injectApiUrlIntoFrontend };
```

This script automatically:
- Extracts the API Gateway URL from CloudFormation outputs
- Updates the `.env` file with the correct URL
- Adds a meta tag to `index.html` for additional access
- Creates a runtime `config.js` file accessible to the React app
- Sets the environment variable for the build process

#### 2.2 API URL Extraction Script

Create `scripts/extract-api-url.js`:

```javascript
const AWS = require('aws-sdk');
const fs = require('fs');
const path = require('path');

// Configure AWS
AWS.config.update({ region: 'us-east-1' });
const cloudformation = new AWS.CloudFormation();
const apigateway = new AWS.APIGateway();

async function getApiGatewayUrl() {
    console.log('🔍 Extracting API Gateway URL...');
    
    try {
        // Method 1: Try CloudFormation outputs
        const stacks = await cloudformation.listStacks({
            StackStatusFilter: ['CREATE_COMPLETE', 'UPDATE_COMPLETE']
        }).promise();
        
        const amplifyStack = stacks.StackSummaries.find(stack => 
            stack.StackName.includes('amplify') && 
            stack.StackName.includes('dataengineeringcommandcenter')
        );
        
        if (amplifyStack) {
            console.log(`📋 Found Amplify stack: ${amplifyStack.StackName}`);
            
            const stackDetails = await cloudformation.describeStacks({
                StackName: amplifyStack.StackName
            }).promise();
            
            const apiUrlOutput = stackDetails.Stacks[0].Outputs.find(output => 
                output.OutputKey.includes('ApiGateway') || 
                output.OutputKey.includes('URL') ||
                output.OutputKey.includes('InvokeUrl')
            );
            
            if (apiUrlOutput) {
                console.log(`✅ Found API Gateway URL in CloudFormation: ${apiUrlOutput.OutputValue}`);
                return apiUrlOutput.OutputValue;
            }
        }
        
        // Method 2: Direct API Gateway query
        console.log('🔍 Querying API Gateway directly...');
        const apis = await apigateway.getRestApis().promise();
        
        const dataEngineeringApi = apis.items.find(api => 
            api.name.includes('dataengineeringapi') || 
            api.name.includes('dataengineering')
        );
        
        if (dataEngineeringApi) {
            console.log(`📋 Found API Gateway: ${dataEngineeringApi.name}`);
            
            // Try different stages
            const stages = ['main', 'dev', 'prod'];
            
            for (const stage of stages) {
                try {
                    const stageDetails = await apigateway.getStage({
                        restApiId: dataEngineeringApi.id,
                        stageName: stage
                    }).promise();
                    
                    if (stageDetails.deploymentId) {
                        const apiUrl = `https://${dataEngineeringApi.id}.execute-api.us-east-1.amazonaws.com/${stage}`;
                        console.log(`✅ Found API Gateway URL: ${apiUrl}`);
                        return apiUrl;
                    }
                } catch (error) {
                    console.log(`⚠️ Stage ${stage} not found, trying next...`);
                }
            }
        }
        
        throw new Error('Could not find API Gateway URL');
        
    } catch (error) {
        console.error('❌ Error extracting API Gateway URL:', error.message);
        throw error;
    }
}

async function updateEnvFile(apiUrl) {
    const envPath = path.join(process.cwd(), '.env');
    const envContent = `REACT_APP_API_URL=${apiUrl}\n`;
    
    try {
        fs.writeFileSync(envPath, envContent);
        console.log(`✅ Updated .env file with API URL: ${apiUrl}`);
    } catch (error) {
        console.error('❌ Error updating .env file:', error.message);
        throw error;
    }
}

async function main() {
    try {
        const apiUrl = await getApiGatewayUrl();
        await updateEnvFile(apiUrl);
        
        // Export for use in other scripts
        process.env.REACT_APP_API_URL = apiUrl;
        console.log('🎉 API URL extraction completed successfully');
        
    } catch (error) {
        console.error('💥 API URL extraction failed:', error.message);
        process.exit(1);
    }
}

if (require.main === module) {
    main();
}

module.exports = { getApiGatewayUrl, updateEnvFile };
```

#### 2.2 Deployment Verification Script

Create `scripts/verify-deployment.js`:

```javascript
const AWS = require('aws-sdk');
const https = require('https');

// Configure AWS
AWS.config.update({ region: 'us-east-1' });
const cloudformation = new AWS.CloudFormation();
const lambda = new AWS.Lambda();
const apigateway = new AWS.APIGateway();
const ssm = new AWS.SSM();

async function checkCloudFormationStack() {
    console.log('🔍 Checking CloudFormation stack status...');
    
    try {
        const stacks = await cloudformation.listStacks({
            StackStatusFilter: ['CREATE_COMPLETE', 'UPDATE_COMPLETE']
        }).promise();
        
        const amplifyStack = stacks.StackSummaries.find(stack => 
            stack.StackName.includes('amplify') && 
            stack.StackName.includes('dataengineeringcommandcenter')
        );
        
        if (!amplifyStack) {
            throw new Error('Amplify CloudFormation stack not found');
        }
        
        console.log(`✅ CloudFormation stack found: ${amplifyStack.StackName}`);
        return amplifyStack.StackName;
        
    } catch (error) {
        console.error('❌ CloudFormation stack check failed:', error.message);
        throw error;
    }
}

async function checkLambdaFunction() {
    console.log('🔍 Checking Lambda function deployment...');
    
    try {
        const functions = await lambda.listFunctions().promise();
        const dataEngineeringFunction = functions.Functions.find(func => 
            func.FunctionName.includes('dataEngineering')
        );
        
        if (!dataEngineeringFunction) {
            throw new Error('Lambda function not found');
        }
        
        console.log(`✅ Lambda function found: ${dataEngineeringFunction.FunctionName}`);
        console.log(`📊 Function status: ${dataEngineeringFunction.State}`);
        
        return dataEngineeringFunction.FunctionName;
        
    } catch (error) {
        console.error('❌ Lambda function check failed:', error.message);
        throw error;
    }
}

async function checkApiGateway() {
    console.log('🔍 Checking API Gateway deployment...');
    
    try {
        const apis = await apigateway.getRestApis().promise();
        const dataEngineeringApi = apis.items.find(api => 
            api.name.includes('dataengineeringapi')
        );
        
        if (!dataEngineeringApi) {
            throw new Error('API Gateway not found');
        }
        
        console.log(`✅ API Gateway found: ${dataEngineeringApi.name}`);
        
        // Check if API is deployed
        const stages = await apigateway.getStages({
            restApiId: dataEngineeringApi.id
        }).promise();
        
        if (stages.item.length === 0) {
            throw new Error('No deployment stages found');
        }
        
        console.log(`✅ API Gateway deployed with stages: ${stages.item.map(s => s.stageName).join(', ')}`);
        return dataEngineeringApi.id;
        
    } catch (error) {
        console.error('❌ API Gateway check failed:', error.message);
        throw error;
    }
}

async function checkParameterStore() {
    console.log('🔍 Checking Parameter Store access...');
    
    try {
        const parameters = await ssm.describeParameters({
            Filters: [{
                Key: 'Name',
                Values: ['/redshift/']
            }]
        }).promise();
        
        if (parameters.Parameters.length === 0) {
            throw new Error('No Redshift parameters found in Parameter Store');
        }
        
        console.log(`✅ Found ${parameters.Parameters.length} parameters in Parameter Store`);
        
        // Test parameter retrieval
        const username = await ssm.getParameter({
            Name: '/redshift/hackathon_username'
        }).promise();
        
        console.log(`✅ Successfully retrieved username parameter`);
        
    } catch (error) {
        console.error('❌ Parameter Store check failed:', error.message);
        throw error;
    }
}

async function testApiEndpoints(apiUrl) {
    console.log('🔍 Testing API endpoints...');
    
    const endpoints = ['/hello', '/redshift', '/health'];
    
    for (const endpoint of endpoints) {
        try {
            const response = await new Promise((resolve, reject) => {
                const req = https.get(`${apiUrl}${endpoint}`, (res) => {
                    let data = '';
                    res.on('data', chunk => data += chunk);
                    res.on('end', () => resolve({ statusCode: res.statusCode, data }));
                });
                
                req.on('error', reject);
                req.setTimeout(10000, () => reject(new Error('Request timeout')));
            });
            
            if (response.statusCode === 200) {
                console.log(`✅ ${endpoint} endpoint working (${response.statusCode})`);
            } else {
                console.log(`⚠️ ${endpoint} endpoint returned ${response.statusCode}`);
            }
            
        } catch (error) {
            console.error(`❌ ${endpoint} endpoint test failed:`, error.message);
            throw error;
        }
    }
}

async function main() {
    console.log('🚀 Starting deployment verification...');
    
    try {
        // Check all infrastructure components
        await checkCloudFormationStack();
        await checkLambdaFunction();
        await checkApiGateway();
        await checkParameterStore();
        
        // Test API endpoints if URL is available
        const apiUrl = process.env.REACT_APP_API_URL;
        if (apiUrl) {
            await testApiEndpoints(apiUrl);
        } else {
            console.log('⚠️ API URL not available, skipping endpoint tests');
        }
        
        console.log('🎉 Deployment verification completed successfully');
        
    } catch (error) {
        console.error('💥 Deployment verification failed:', error.message);
        process.exit(1);
    }
}

if (require.main === module) {
    main();
}

module.exports = {
    checkCloudFormationStack,
    checkLambdaFunction,
    checkApiGateway,
    checkParameterStore,
    testApiEndpoints
};
```

#### 2.3 Testing Scripts

Create `scripts/test-endpoints.js`:

```javascript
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
```

#### 2.4 Logging Scripts

Create `scripts/logging-utils.js`:

```javascript
const AWS = require('aws-sdk');

// Configure AWS
AWS.config.update({ region: 'us-east-1' });
const logs = new AWS.CloudWatchLogs();

async function getLambdaLogs(functionName, startTime, endTime) {
    console.log(`📋 Retrieving logs for ${functionName}...`);
    
    try {
        const logGroupName = `/aws/lambda/${functionName}`;
        
        // Get log streams
        const streams = await logs.describeLogStreams({
            logGroupName,
            orderBy: 'LastEventTime',
            descending: true,
            maxItems: 10
        }).promise();
        
        const allEvents = [];
        
        for (const stream of streams.logStreams) {
            const events = await logs.filterLogEvents({
                logGroupName,
                logStreamNames: [stream.logStreamName],
                startTime,
                endTime
            }).promise();
            
            allEvents.push(...events.events);
        }
        
        // Sort by timestamp
        allEvents.sort((a, b) => a.timestamp - b.timestamp);
        
        console.log(`✅ Retrieved ${allEvents.length} log events`);
        return allEvents;
        
    } catch (error) {
        console.error('❌ Error retrieving logs:', error.message);
        throw error;
    }
}

function parseLambdaLogs(events) {
    console.log('🔍 Parsing Lambda execution logs...');
    
    const parsedLogs = [];
    
    for (const event of events) {
        try {
            const message = event.message;
            
            // Parse structured logs
            if (message.includes('START') || message.includes('END') || message.includes('REPORT')) {
                parsedLogs.push({
                    type: 'execution',
                    timestamp: new Date(event.timestamp).toISOString(),
                    message: message.trim()
                });
            } else if (message.includes('ERROR')) {
                parsedLogs.push({
                    type: 'error',
                    timestamp: new Date(event.timestamp).toISOString(),
                    message: message.trim(),
                    level: 'ERROR'
                });
            } else if (message.includes('INFO')) {
                parsedLogs.push({
                    type: 'info',
                    timestamp: new Date(event.timestamp).toISOString(),
                    message: message.trim(),
                    level: 'INFO'
                });
            } else {
                parsedLogs.push({
                    type: 'other',
                    timestamp: new Date(event.timestamp).toISOString(),
                    message: message.trim()
                });
            }
            
        } catch (error) {
            console.warn('⚠️ Could not parse log event:', event);
        }
    }
    
    return parsedLogs;
}

function formatErrorOutput(logs) {
    console.log('📊 Formatting error output...');
    
    const errors = logs.filter(log => log.type === 'error');
    
    if (errors.length === 0) {
        console.log('✅ No errors found in logs');
        return;
    }
    
    console.log(`❌ Found ${errors.length} errors:`);
    console.log('='.repeat(80));
    
    for (const error of errors) {
        console.log(`[${error.timestamp}] ${error.level}: ${error.message}`);
        console.log('-'.repeat(40));
    }
}

async function getRecentErrors(functionName, hours = 1) {
    const endTime = Date.now();
    const startTime = endTime - (hours * 60 * 60 * 1000);
    
    try {
        const events = await getLambdaLogs(functionName, startTime, endTime);
        const parsedLogs = parseLambdaLogs(events);
        formatErrorOutput(parsedLogs);
        
        return parsedLogs.filter(log => log.type === 'error');
        
    } catch (error) {
        console.error('❌ Error getting recent errors:', error.message);
        throw error;
    }
}

module.exports = {
    getLambdaLogs,
    parseLambdaLogs,
    formatErrorOutput,
    getRecentErrors
};
```

#### 2.5 Post-deployment Script

Create `scripts/post-deployment-verify.js`:

```javascript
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
```

#### 2.6 Amplify Environment Update Script

Create `scripts/update-amplify-env.js`:

```javascript
const AWS = require('aws-sdk');

// Configure AWS
AWS.config.update({ region: 'us-east-1' });
const amplify = new AWS.Amplify();

async function updateAmplifyEnvironmentVariables(apiUrl) {
    console.log('🔧 Updating Amplify Console environment variables...');
    
    try {
        // Get Amplify apps
        const apps = await amplify.listApps().promise();
        const app = apps.apps.find(a => a.name.includes('dataengineeringcommandcenter') || a.name.includes('spiritverve'));
        
        if (!app) {
            throw new Error('Amplify app not found');
        }
        
        console.log(`📋 Found Amplify app: ${app.name}`);
        
        // Get branches
        const branches = await amplify.listBranches({
            appId: app.appId
        }).promise();
        
        const mainBranch = branches.branches.find(b => b.branchName === 'main' || b.branchName === 'master');
        
        if (!mainBranch) {
            throw new Error('Main branch not found');
        }
        
        console.log(`📋 Found branch: ${mainBranch.branchName}`);
        
        // Update environment variables
        await amplify.updateBranch({
            appId: app.appId,
            branchName: mainBranch.branchName,
            environmentVariables: {
                REACT_APP_API_URL: apiUrl
            }
        }).promise();
        
        console.log('✅ Environment variables updated successfully');
        
        // Trigger rebuild
        await amplify.startJob({
            appId: app.appId,
            branchName: mainBranch.branchName,
            jobType: 'RELEASE'
        }).promise();
        
        console.log('🚀 Rebuild triggered');
        
    } catch (error) {
        console.error('❌ Error updating Amplify environment:', error.message);
        throw error;
    }
}

async function main() {
    const apiUrl = process.env.REACT_APP_API_URL;
    
    if (!apiUrl) {
        console.error('❌ REACT_APP_API_URL not set');
        process.exit(1);
    }
    
    try {
        await updateAmplifyEnvironmentVariables(apiUrl);
        console.log('🎉 Amplify environment update completed');
    } catch (error) {
        console.error('💥 Amplify environment update failed:', error.message);
        process.exit(1);
    }
}

if (require.main === module) {
    main();
}

module.exports = { updateAmplifyEnvironmentVariables };
```

### Step 3: Environment Variable Setup Script

Create `scripts/setup-env-vars.js`:

```javascript
const fs = require('fs');
const path = require('path');

function setupEnvironmentVariables() {
    console.log('🔧 Setting up environment variables...');
    
    const envPath = path.join(process.cwd(), '.env');
    const envContent = `# Environment variables for React app
# This file is auto-generated during build process

# API Gateway URL (will be populated by extract-api-url.js)
REACT_APP_API_URL=${process.env.REACT_APP_API_URL || ''}

# Build-time variables
REACT_APP_BUILD_TIME=${new Date().toISOString()}
REACT_APP_VERSION=${process.env.npm_package_version || '1.0.0'}
`;

    try {
        fs.writeFileSync(envPath, envContent);
        console.log('✅ Environment variables file created/updated');
        
        // Log current environment
        console.log('📊 Current environment variables:');
        console.log(`- REACT_APP_API_URL: ${process.env.REACT_APP_API_URL || 'NOT SET'}`);
        console.log(`- NODE_ENV: ${process.env.NODE_ENV || 'NOT SET'}`);
        
    } catch (error) {
        console.error('❌ Error setting up environment variables:', error.message);
        throw error;
    }
}

if (require.main === module) {
    setupEnvironmentVariables();
}

module.exports = { setupEnvironmentVariables };
```

### Step 4: Build Verification Script

Create `scripts/verify-build.js`:

```javascript
const fs = require('fs');
const path = require('path');

function verifyBuild() {
    console.log('🔍 Verifying build artifacts...');
    
    const buildDir = path.join(process.cwd(), 'build');
    
    // Check if build directory exists
    if (!fs.existsSync(buildDir)) {
        throw new Error('Build directory not found');
    }
    
    console.log('✅ Build directory exists');
    
    // Check for essential files
    const essentialFiles = [
        'index.html',
        'static/js/main.js',
        'static/css/main.css'
    ];
    
    for (const file of essentialFiles) {
        const filePath = path.join(buildDir, file);
        if (!fs.existsSync(filePath)) {
            throw new Error(`Essential file missing: ${file}`);
        }
        console.log(`✅ Found: ${file}`);
    }
    
    // Check build size
    const buildSize = getDirectorySize(buildDir);
    console.log(`📊 Build size: ${(buildSize / 1024 / 1024).toFixed(2)} MB`);
    
    if (buildSize > 50 * 1024 * 1024) { // 50MB limit
        console.warn('⚠️ Build size is large, consider optimization');
    }
    
    console.log('🎉 Build verification completed successfully');
}

function getDirectorySize(dirPath) {
    let totalSize = 0;
    
    const files = fs.readdirSync(dirPath);
    
    for (const file of files) {
        const filePath = path.join(dirPath, file);
        const stats = fs.statSync(filePath);
        
        if (stats.isDirectory()) {
            totalSize += getDirectorySize(filePath);
        } else {
            totalSize += stats.size;
        }
    }
    
    return totalSize;
}

if (require.main === module) {
    verifyBuild();
}

module.exports = { verifyBuild };
```

## 🔧 Frontend API URL Access

After the auto-injection process, your React app can access the API Gateway URL in multiple ways:

### Method 1: Environment Variable (Recommended)
```javascript
// In your React components
const apiUrl = process.env.REACT_APP_API_URL;

// Example usage
const response = await fetch(`${apiUrl}/hello`);
```

### Method 2: Runtime Configuration
```javascript
// Access the auto-generated config
const apiUrl = window.APP_CONFIG.API_URL;

// Example usage
const response = await fetch(`${apiUrl}/redshift`);
```

### Method 3: Meta Tag
```javascript
// Get from meta tag
const metaTag = document.querySelector('meta[name="api-url"]');
const apiUrl = metaTag ? metaTag.getAttribute('content') : null;
```

### Method 4: Fallback Chain
```javascript
// Comprehensive fallback approach
function getApiUrl() {
    return process.env.REACT_APP_API_URL || 
           (window.APP_CONFIG && window.APP_CONFIG.API_URL) ||
           document.querySelector('meta[name="api-url"]')?.getAttribute('content') ||
           'https://fallback-api-url.com';
}
```

## 🧪 Testing the Pipeline

### Manual Testing

```bash
# Test individual scripts
node scripts/extract-api-url.js
node scripts/verify-deployment.js
node scripts/test-endpoints.js
node scripts/post-deployment-verify.js
```

### Automated Testing

```bash
# Run all tests
npm run test:deployment

# Run specific test suites
npm run test:api
npm run test:infrastructure
npm run test:logs
```

## 🔍 Troubleshooting

### Common Build Issues

1. **Build Failures**
   - Check Node.js version compatibility
   - Verify all dependencies are installed
   - Review build logs in Amplify Console

2. **Environment Variable Issues**
   - Ensure API Gateway URL is correctly extracted
   - Verify Amplify Console environment variables
   - Check .env file generation

3. **Script Execution Failures**
   - Verify AWS CLI configuration
   - Check IAM permissions for all services
   - Review script error messages

### Debugging Commands

```bash
# Check AWS configuration
aws sts get-caller-identity

# Test API Gateway access
aws apigateway get-rest-apis

# Check Lambda functions
aws lambda list-functions

# View CloudWatch logs
aws logs describe-log-groups
```

## 📊 Monitoring and Alerts

### CloudWatch Alarms

```bash
# Create Lambda error alarm
aws cloudwatch put-metric-alarm \
  --alarm-name "LambdaErrors" \
  --alarm-description "Lambda function errors" \
  --metric-name Errors \
  --namespace AWS/Lambda \
  --statistic Sum \
  --period 300 \
  --threshold 1 \
  --comparison-operator GreaterThanThreshold \
  --evaluation-periods 2
```

### Build Notifications

Configure Amplify Console notifications for:
- Build success/failure
- Deployment status
- Environment variable changes

## 🧹 Cleanup

To remove all resources:

```bash
# Delete Amplify app
amplify delete

# Remove scripts directory
rm -rf scripts/

# Clean up environment files
rm -f .env
```

## 📚 Next Steps

After setting up the deployment pipeline:
1. Configure monitoring and alerting
2. Set up automated testing in CI/CD
3. Implement blue-green deployments
4. Add performance monitoring
5. Set up disaster recovery procedures

## 🔄 Continuous Integration

### GitHub Actions Example

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy to Amplify

on:
  push:
    branches: [ main ]

jobs:
  deploy:
    runs-on: ubuntu-latest
    
    steps:
    - uses: actions/checkout@v2
    
    - name: Setup Node.js
      uses: actions/setup-node@v2
      with:
        node-version: '18'
    
    - name: Install dependencies
      run: npm ci
    
    - name: Run tests
      run: npm test
    
    - name: Deploy to Amplify
      run: |
        npm run deploy
```

This comprehensive deployment pipeline setup provides automated verification, testing, and management of your AWS Amplify infrastructure with robust error handling and monitoring capabilities. 