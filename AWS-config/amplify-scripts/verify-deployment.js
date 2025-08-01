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