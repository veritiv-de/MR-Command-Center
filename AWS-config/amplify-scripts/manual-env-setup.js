const AWS = require('aws-sdk');
const fs = require('fs');
const path = require('path');

// Configure AWS
AWS.config.update({ region: 'us-east-1' });
const amplify = new AWS.Amplify();

async function getApiGatewayUrl() {
    console.log('🔍 Extracting API Gateway URL...');
    
    try {
        // Try to read from CloudFormation outputs
        const cloudformation = new AWS.CloudFormation();
        const stacks = await cloudformation.listStacks({
            StackStatusFilter: ['CREATE_COMPLETE', 'UPDATE_COMPLETE']
        }).promise();
        
        // Look for the API Gateway stack
        const apiStack = stacks.StackSummaries.find(stack => 
            stack.StackName.includes('dataengineeringapi') || 
            stack.StackName.includes('amplify')
        );
        
        if (apiStack) {
            console.log(`📋 Found stack: ${apiStack.StackName}`);
            
            const outputs = await cloudformation.describeStacks({
                StackName: apiStack.StackName
            }).promise();
            
            const apiUrlOutput = outputs.Stacks[0].Outputs?.find(output => 
                output.OutputKey === 'ApiGatewayURL' || 
                output.OutputKey === 'RootUrl' ||
                output.OutputKey.includes('URL')
            );
            
            if (apiUrlOutput) {
                console.log(`✅ Found API URL: ${apiUrlOutput.OutputValue}`);
                return apiUrlOutput.OutputValue;
            }
        }
        
        // Fallback: try to construct from known pattern
        console.log('⚠️ Could not find API URL in CloudFormation, trying fallback...');
        return null;
        
    } catch (error) {
        console.error('❌ Error extracting API URL:', error.message);
        return null;
    }
}

async function updateAmplifyEnvironmentVariables(apiUrl) {
    console.log('🔧 Updating Amplify Console environment variables...');
    
    try {
        // Get Amplify apps
        const apps = await amplify.listApps().promise();
        console.log(`📋 Found ${apps.apps.length} Amplify apps:`);
        apps.apps.forEach(app => console.log(`  - ${app.name} (${app.appId})`));
        
        // Try to find the app by various possible names
        const app = apps.apps.find(a => 
            a.name.includes('command-center') || 
            a.name.includes('dataengineering') ||
            a.name.includes('spiritverve') ||
            a.name.includes('veritiv')
        );
        
        if (!app) {
            console.error('❌ Amplify app not found. Available apps:');
            apps.apps.forEach(a => console.log(`  - ${a.name}`));
            throw new Error('Amplify app not found');
        }
        
        console.log(`📋 Using Amplify app: ${app.name} (${app.appId})`);
        
        // Get branches
        const branches = await amplify.listBranches({
            appId: app.appId
        }).promise();
        
        console.log(`📋 Found ${branches.branches.length} branches:`);
        branches.branches.forEach(branch => console.log(`  - ${branch.branchName}`));
        
        const mainBranch = branches.branches.find(b => 
            b.branchName === 'main' || 
            b.branchName === 'master'
        );
        
        if (!mainBranch) {
            console.error('❌ Main branch not found. Available branches:');
            branches.branches.forEach(b => console.log(`  - ${b.branchName}`));
            throw new Error('Main branch not found');
        }
        
        console.log(`📋 Using branch: ${mainBranch.branchName}`);
        
        // Get current environment variables
        const currentBranch = await amplify.getBranch({
            appId: app.appId,
            branchName: mainBranch.branchName
        }).promise();
        
        console.log('📊 Current environment variables:');
        if (currentBranch.branch.environmentVariables) {
            Object.entries(currentBranch.branch.environmentVariables).forEach(([key, value]) => {
                console.log(`  - ${key}: ${value}`);
            });
        } else {
            console.log('  - No environment variables set');
        }
        
        // Prepare new environment variables
        const newEnvVars = {
            ...currentBranch.branch.environmentVariables,
            REACT_APP_API_URL: apiUrl,
            REACT_APP_BUILD_TIME: new Date().toISOString(),
            REACT_APP_VERSION: '1.0.0'
        };
        
        console.log('📊 New environment variables to set:');
        Object.entries(newEnvVars).forEach(([key, value]) => {
            console.log(`  - ${key}: ${value}`);
        });
        
        // Update environment variables
        await amplify.updateBranch({
            appId: app.appId,
            branchName: mainBranch.branchName,
            environmentVariables: newEnvVars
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
        console.error('Full error:', error);
        throw error;
    }
}

async function main() {
    console.log('🔧 Manual Amplify Environment Setup');
    console.log('==================================');
    
    try {
        // Get API URL
        let apiUrl = process.env.REACT_APP_API_URL;
        
        if (!apiUrl) {
            console.log('🔍 REACT_APP_API_URL not set, trying to extract from CloudFormation...');
            apiUrl = await getApiGatewayUrl();
        }
        
        if (!apiUrl) {
            console.error('❌ Could not determine API URL');
            console.log('💡 You can manually set REACT_APP_API_URL environment variable');
            console.log('💡 Or run this script after the API Gateway is deployed');
            process.exit(1);
        }
        
        console.log(`📋 Using API URL: ${apiUrl}`);
        
        // Update Amplify environment
        await updateAmplifyEnvironmentVariables(apiUrl);
        
        console.log('🎉 Manual environment setup completed successfully!');
        console.log('📋 Next steps:');
        console.log('  1. Check the Amplify Console for the updated environment variables');
        console.log('  2. Wait for the rebuild to complete');
        console.log('  3. Test the API connection using the new test button');
        
    } catch (error) {
        console.error('💥 Manual environment setup failed:', error.message);
        console.log('💡 You may need to manually set the environment variable in Amplify Console');
        process.exit(1);
    }
}

if (require.main === module) {
    main();
}

module.exports = { 
    updateAmplifyEnvironmentVariables, 
    getApiGatewayUrl 
}; 