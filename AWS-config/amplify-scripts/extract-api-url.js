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