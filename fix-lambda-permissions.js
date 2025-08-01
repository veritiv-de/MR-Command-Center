const { exec } = require('child_process');
const util = require('util');
const execAsync = util.promisify(exec);

async function fixLambdaPermissions() {
    console.log('🔧 Fixing Lambda Permissions');
    console.log('===========================\n');
    
    const roleArn = 'arn:aws:iam::353328443169:role/service-role/hello-world-lambda-role';
    const functionName = 'prod-command-center-dataEngineering';
    
    try {
        console.log('1. Checking current role trust policy...');
        
        // Get current trust policy
        const { stdout: currentPolicy } = await execAsync(`aws iam get-role --role-name service-role/hello-world-lambda-role --query 'Role.AssumeRolePolicyDocument' --output json`);
        console.log('Current trust policy:', currentPolicy);
        
        // Create updated trust policy that includes API Gateway
        const updatedPolicy = {
            "Version": "2012-10-17",
            "Statement": [
                {
                    "Effect": "Allow",
                    "Principal": {
                        "Service": "lambda.amazonaws.com"
                    },
                    "Action": "sts:AssumeRole"
                },
                {
                    "Effect": "Allow",
                    "Principal": {
                        "Service": "apigateway.amazonaws.com"
                    },
                    "Action": "sts:AssumeRole"
                }
            ]
        };
        
        console.log('\n2. Updating role trust policy...');
        const policyFile = 'updated-trust-policy.json';
        require('fs').writeFileSync(policyFile, JSON.stringify(updatedPolicy, null, 2));
        
        await execAsync(`aws iam update-assume-role-policy --role-name service-role/hello-world-lambda-role --policy-document file://${policyFile}`);
        console.log('✅ Trust policy updated successfully');
        
        // Clean up
        require('fs').unlinkSync(policyFile);
        
        console.log('\n3. Adding Lambda permissions for API Gateway...');
        
        // Get API Gateway ID
        const { stdout: apiId } = await execAsync('aws apigateway get-rest-apis --query "items[?name==\'dataengineeringapi\'].id" --output text');
        const apiGatewayId = apiId.trim();
        
        if (apiGatewayId) {
            console.log(`Found API Gateway ID: ${apiGatewayId}`);
            
            // Add Lambda permissions
            await execAsync(`aws lambda add-permission --function-name ${functionName} --statement-id apigateway-redshift --action lambda:InvokeFunction --principal apigateway.amazonaws.com --source-arn arn:aws:execute-api:us-east-1:353328443169:${apiGatewayId}/*/GET/redshift`);
            console.log('✅ Lambda permissions added successfully');
        } else {
            console.log('❌ Could not find API Gateway ID');
        }
        
        console.log('\n🎉 Lambda permissions fixed!');
        console.log('💡 Try testing the /redshift endpoint again in the API Gateway console');
        
    } catch (error) {
        console.error('❌ Error fixing permissions:', error.message);
        console.log('\n💡 Manual steps to fix:');
        console.log('1. Go to AWS Console → IAM → Roles');
        console.log('2. Find role: service-role/hello-world-lambda-role');
        console.log('3. Click "Trust relationships" tab');
        console.log('4. Click "Edit trust policy"');
        console.log('5. Add this statement to the policy:');
        console.log(JSON.stringify({
            "Effect": "Allow",
            "Principal": {
                "Service": "apigateway.amazonaws.com"
            },
            "Action": "sts:AssumeRole"
        }, null, 2));
    }
}

if (require.main === module) {
    fixLambdaPermissions();
}

module.exports = { fixLambdaPermissions }; 