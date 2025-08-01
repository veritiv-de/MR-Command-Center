const AWS = require('aws-sdk');

// Configure AWS
AWS.config.update({ region: 'us-east-1' });

async function getApiGatewayUrl() {
    console.log('🔍 Extracting API Gateway URL...');
    
    try {
        // Try to read from CloudFormation outputs
        const cloudformation = new AWS.CloudFormation();
        const stacks = await cloudformation.listStacks({
            StackStatusFilter: ['CREATE_COMPLETE', 'UPDATE_COMPLETE']
        }).promise();
        
        console.log(`📋 Found ${stacks.StackSummaries.length} CloudFormation stacks`);
        
        // Look for the API Gateway stack
        const apiStacks = stacks.StackSummaries.filter(stack => 
            stack.StackName.includes('dataengineeringapi') || 
            stack.StackName.includes('amplify') ||
            stack.StackName.includes('api')
        );
        
        console.log(`📋 Found ${apiStacks.length} potential API stacks:`);
        apiStacks.forEach(stack => console.log(`  - ${stack.StackName}`));
        
        for (const apiStack of apiStacks) {
            console.log(`\n🔍 Checking stack: ${apiStack.StackName}`);
            
            const outputs = await cloudformation.describeStacks({
                StackName: apiStack.StackName
            }).promise();
            
            console.log(`📊 Stack outputs:`);
            outputs.Stacks[0].Outputs?.forEach(output => {
                console.log(`  - ${output.OutputKey}: ${output.OutputValue}`);
            });
            
            const apiUrlOutput = outputs.Stacks[0].Outputs?.find(output => 
                output.OutputKey === 'ApiGatewayURL' || 
                output.OutputKey === 'RootUrl' ||
                output.OutputKey.includes('URL') ||
                output.OutputKey.includes('Gateway')
            );
            
            if (apiUrlOutput) {
                console.log(`\n✅ Found API URL in stack ${apiStack.StackName}:`);
                console.log(`   ${apiUrlOutput.OutputKey}: ${apiUrlOutput.OutputValue}`);
                return apiUrlOutput.OutputValue;
            }
        }
        
        console.log('\n⚠️ Could not find API URL in CloudFormation outputs');
        console.log('💡 You may need to:');
        console.log('   1. Check if the API Gateway is deployed');
        console.log('   2. Look for the API URL in the AWS Console');
        console.log('   3. Manually set REACT_APP_API_URL in Amplify Console');
        
        return null;
        
    } catch (error) {
        console.error('❌ Error extracting API URL:', error.message);
        return null;
    }
}

async function main() {
    console.log('🔧 API Gateway URL Extractor');
    console.log('============================');
    
    const apiUrl = await getApiGatewayUrl();
    
    if (apiUrl) {
        console.log('\n🎉 SUCCESS!');
        console.log('📋 To manually set this in Amplify Console:');
        console.log('   1. Go to AWS Amplify Console');
        console.log('   2. Select your app');
        console.log('   3. Go to Environment Variables');
        console.log('   4. Add: REACT_APP_API_URL');
        console.log(`   5. Set value to: ${apiUrl}`);
        console.log('   6. Save and redeploy');
        
        console.log('\n📋 Environment variable to set:');
        console.log(`REACT_APP_API_URL=${apiUrl}`);
    } else {
        console.log('\n❌ Could not extract API URL');
        console.log('💡 Check your AWS Console for the API Gateway URL');
    }
}

if (require.main === module) {
    main();
}

module.exports = { getApiGatewayUrl }; 