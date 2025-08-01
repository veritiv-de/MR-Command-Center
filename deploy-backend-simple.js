const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 Starting simplified backend deployment...');

// Step 1: Set up Parameter Store using AWS CLI
console.log('\n📦 Step 1: Setting up Parameter Store parameters...');
try {
    // Create username parameter
    execSync('aws ssm put-parameter --name "/redshift/hackathon_username" --value "aws_etl" --type "String" --description "Redshift database username" --overwrite', { stdio: 'inherit' });
    console.log('✅ Created username parameter');

    // Create password parameter (SecureString)
    execSync('aws ssm put-parameter --name "/redshift/hackathon_password" --value "your-secure-password-here" --type "SecureString" --description "Redshift database password" --overwrite', { stdio: 'inherit' });
    console.log('✅ Created password parameter');

    // List parameters to verify
    execSync('aws ssm describe-parameters --filters "Key=Name,Values=/redshift/"', { stdio: 'inherit' });
    console.log('✅ Parameter Store setup completed');
} catch (error) {
    console.error('❌ Parameter Store setup failed:', error.message);
    process.exit(1);
}

// Step 2: Install Lambda dependencies
console.log('\n📦 Step 2: Installing Lambda function dependencies...');
try {
    const lambdaPath = path.join(__dirname, 'amplify', 'backend', 'function', 'dataEngineering', 'src');
    execSync('npm install', { cwd: lambdaPath, stdio: 'inherit' });
    console.log('✅ Lambda dependencies installed');
} catch (error) {
    console.error('❌ Lambda dependencies installation failed:', error.message);
    process.exit(1);
}

// Step 3: Create Lambda deployment package using PowerShell
console.log('\n📦 Step 3: Creating Lambda deployment package...');
try {
    const lambdaPath = path.join(__dirname, 'amplify', 'backend', 'function', 'dataEngineering', 'src');
    
    // Use PowerShell to create zip file
    const zipCommand = `powershell -Command "Compress-Archive -Path '${lambdaPath}\\*' -DestinationPath '${path.join(__dirname, 'lambda-deployment.zip')}' -Force"`;
    execSync(zipCommand, { stdio: 'inherit' });
    console.log('✅ Lambda deployment package created');
} catch (error) {
    console.error('❌ Lambda deployment package creation failed:', error.message);
    process.exit(1);
}

// Step 4: Deploy Lambda function
console.log('\n📦 Step 4: Deploying Lambda function...');
try {
    const functionName = 'prod-command-center-dataEngineering';
    const deploymentZip = path.join(__dirname, 'lambda-deployment.zip');
    
    // Try to create the function
    try {
        execSync(`aws lambda create-function --function-name ${functionName} --runtime nodejs18.x --role arn:aws:iam::353328443169:role/service-role/hello-world-lambda-role --handler index.handler --zip-file fileb://${deploymentZip} --timeout 900 --memory-size 10240 --environment Variables='{ENV=prod,REGION=us-east-1,REDSHIFT_HOST=prod-redshift-instance.cbgfkhkxtpk8.us-east-1.redshift.amazonaws.com,REDSHIFT_PORT=5439,REDSHIFT_DATABASE=veritiv,REDSHIFT_SSL=true}' --vpc-config SecurityGroupIds=sg-00227440fd61ff7bc,SubnetIds=subnet-444aee0f,subnet-b49e7b9b`, { stdio: 'inherit' });
        console.log('✅ Lambda function created');
    } catch (createError) {
        console.log('⚠️  Lambda function may already exist, attempting to update...');
        execSync(`aws lambda update-function-code --function-name ${functionName} --zip-file fileb://${deploymentZip}`, { stdio: 'inherit' });
        console.log('✅ Lambda function updated');
    }
} catch (error) {
    console.error('❌ Lambda function deployment failed:', error.message);
    process.exit(1);
}

// Step 5: Create API Gateway
console.log('\n📦 Step 5: Creating API Gateway...');
try {
    // Create REST API
    const apiResponse = execSync('aws apigateway create-rest-api --name dataengineeringapi --description "Data Engineering API"', { encoding: 'utf8' });
    const apiId = JSON.parse(apiResponse).id;
    console.log(`✅ API Gateway created with ID: ${apiId}`);

    // Get root resource ID
    const rootResponse = execSync(`aws apigateway get-resources --rest-api-id ${apiId}`, { encoding: 'utf8' });
    const rootResourceId = JSON.parse(rootResponse).items[0].id;

    // Create resources and methods
    const resources = [
        { name: 'hello', methods: ['GET'] },
        { name: 'health', methods: ['GET'] },
        { name: 'redshift', methods: ['GET'] },
        { name: 'data-status', methods: ['GET'] },
        { name: 'config', methods: ['GET', 'POST'] }
    ];
    const functionName = 'prod-command-center-dataEngineering';

    for (const resource of resources) {
        // Create resource
        const resourceResponse = execSync(`aws apigateway create-resource --rest-api-id ${apiId} --parent-id ${rootResourceId} --path-part ${resource.name}`, { encoding: 'utf8' });
        const resourceId = JSON.parse(resourceResponse).id;

        // Create methods for this resource
        for (const method of resource.methods) {
            // Create method
            execSync(`aws apigateway put-method --rest-api-id ${apiId} --resource-id ${resourceId} --http-method ${method} --authorization-type NONE`, { stdio: 'inherit' });

            // Create integration
            execSync(`aws apigateway put-integration --rest-api-id ${apiId} --resource-id ${resourceId} --http-method ${method} --type AWS_PROXY --integration-http-method POST --uri arn:aws:apigateway:us-east-1:lambda:path/2015-03-31/functions/arn:aws:lambda:us-east-1:353328443169:function:${functionName}/invocations`, { stdio: 'inherit' });

            console.log(`✅ Created ${resource.name} ${method} endpoint`);
        }
    }

    // Deploy API
    execSync(`aws apigateway create-deployment --rest-api-id ${apiId} --stage-name prod`, { stdio: 'inherit' });
    console.log('✅ API Gateway deployed');

    // Add Lambda permission
    try {
        execSync(`aws lambda add-permission --function-name ${functionName} --statement-id apigateway-prod --action lambda:InvokeFunction --principal apigateway.amazonaws.com --source-arn arn:aws:execute-api:us-east-1:353328443169:${apiId}/*`, { stdio: 'inherit' });
        console.log('✅ Lambda permission added');
    } catch (permissionError) {
        console.log('⚠️  Lambda permission may already exist');
    }

    console.log(`\n🎉 Backend deployment completed successfully!`);
    console.log(`📡 API Gateway URL: https://${apiId}.execute-api.us-east-1.amazonaws.com/prod`);
    console.log(`🔗 Available endpoints:`);
    resources.forEach(resource => {
        resource.methods.forEach(method => {
            console.log(`   - ${method} https://${apiId}.execute-api.us-east-1.amazonaws.com/prod/${resource.name}`);
        });
    });

} catch (error) {
    console.error('❌ API Gateway deployment failed:', error.message);
    process.exit(1);
}

// Cleanup
try {
    fs.unlinkSync('lambda-deployment.zip');
    console.log('✅ Cleaned up deployment package');
} catch (error) {
    console.log('⚠️  Could not clean up deployment package');
}

console.log('\n✅ Backend deployment completed successfully!'); 