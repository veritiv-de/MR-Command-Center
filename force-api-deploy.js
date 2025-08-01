const { execSync } = require('child_process');

console.log('🚀 Force deploying missing API Gateway endpoints...');

// Your API Gateway details
const API_ID = '7jo3d3ycjl';
const FUNCTION_NAME = 'prod-command-center-dataEngineering';
const LAMBDA_ARN = `arn:aws:lambda:us-east-1:353328443169:function:${FUNCTION_NAME}`;

console.log(`API Gateway ID: ${API_ID}`);
console.log(`Lambda Function: ${FUNCTION_NAME}`);

try {
    // Get root resource ID
    console.log('\n📡 Getting root resource ID...');
    const rootResponse = execSync(`aws apigateway get-resources --rest-api-id ${API_ID}`, { encoding: 'utf8' });
    const rootData = JSON.parse(rootResponse);
    const rootResourceId = rootData.items[0].id;
    console.log(`Root Resource ID: ${rootResourceId}`);

    // Create /data-status endpoint
    console.log('\n📡 Creating /data-status endpoint...');
    const dataStatusResponse = execSync(`aws apigateway create-resource --rest-api-id ${API_ID} --parent-id ${rootResourceId} --path-part data-status`, { encoding: 'utf8' });
    const dataStatusId = JSON.parse(dataStatusResponse).id;
    console.log(`Data Status Resource ID: ${dataStatusId}`);

    // Create GET method for /data-status
    execSync(`aws apigateway put-method --rest-api-id ${API_ID} --resource-id ${dataStatusId} --http-method GET --authorization-type NONE`, { stdio: 'inherit' });
    console.log('✅ Created GET method for /data-status');

    // Create integration for /data-status
    execSync(`aws apigateway put-integration --rest-api-id ${API_ID} --resource-id ${dataStatusId} --http-method GET --type AWS_PROXY --integration-http-method POST --uri arn:aws:apigateway:us-east-1:lambda:path/2015-03-31/functions/${LAMBDA_ARN}/invocations`, { stdio: 'inherit' });
    console.log('✅ Created integration for /data-status');

    // Create /config endpoint
    console.log('\n📡 Creating /config endpoint...');
    const configResponse = execSync(`aws apigateway create-resource --rest-api-id ${API_ID} --parent-id ${rootResourceId} --path-part config`, { encoding: 'utf8' });
    const configId = JSON.parse(configResponse).id;
    console.log(`Config Resource ID: ${configId}`);

    // Create GET method for /config
    execSync(`aws apigateway put-method --rest-api-id ${API_ID} --resource-id ${configId} --http-method GET --authorization-type NONE`, { stdio: 'inherit' });
    console.log('✅ Created GET method for /config');

    // Create integration for /config GET
    execSync(`aws apigateway put-integration --rest-api-id ${API_ID} --resource-id ${configId} --http-method GET --type AWS_PROXY --integration-http-method POST --uri arn:aws:apigateway:us-east-1:lambda:path/2015-03-31/functions/${LAMBDA_ARN}/invocations`, { stdio: 'inherit' });
    console.log('✅ Created integration for /config GET');

    // Create POST method for /config
    execSync(`aws apigateway put-method --rest-api-id ${API_ID} --resource-id ${configId} --http-method POST --authorization-type NONE`, { stdio: 'inherit' });
    console.log('✅ Created POST method for /config');

    // Create integration for /config POST
    execSync(`aws apigateway put-integration --rest-api-id ${API_ID} --resource-id ${configId} --http-method POST --type AWS_PROXY --integration-http-method POST --uri arn:aws:apigateway:us-east-1:lambda:path/2015-03-31/functions/${LAMBDA_ARN}/invocations`, { stdio: 'inherit' });
    console.log('✅ Created integration for /config POST');

    // Deploy the API
    console.log('\n📡 Deploying API...');
    execSync(`aws apigateway create-deployment --rest-api-id ${API_ID} --stage-name prod`, { stdio: 'inherit' });
    console.log('✅ API deployed successfully');

    // Add Lambda permission if needed
    try {
        execSync(`aws lambda add-permission --function-name ${FUNCTION_NAME} --statement-id apigateway-data-status --action lambda:InvokeFunction --principal apigateway.amazonaws.com --source-arn arn:aws:execute-api:us-east-1:353328443169:${API_ID}/*`, { stdio: 'inherit' });
        console.log('✅ Lambda permission added');
    } catch (error) {
        console.log('⚠️  Lambda permission may already exist');
    }

    console.log('\n🎉 API Gateway endpoints created successfully!');
    console.log(`📡 API URL: https://${API_ID}.execute-api.us-east-1.amazonaws.com/prod`);
    console.log('🔗 New endpoints:');
    console.log(`   - GET https://${API_ID}.execute-api.us-east-1.amazonaws.com/prod/data-status`);
    console.log(`   - GET https://${API_ID}.execute-api.us-east-1.amazonaws.com/prod/config`);
    console.log(`   - POST https://${API_ID}.execute-api.us-east-1.amazonaws.com/prod/config`);

} catch (error) {
    console.error('❌ Error creating API Gateway endpoints:', error.message);
    console.log('\n🔧 Alternative: You can manually create these in the API Gateway console:');
    console.log('1. Go to API Gateway Console');
    console.log('2. Select your API');
    console.log('3. Click "Create Resource"');
    console.log('4. Create /data-status and /config resources');
    console.log('5. Add GET/POST methods with Lambda integration');
    console.log('6. Deploy the API');
} 