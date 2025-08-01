const { exec } = require('child_process');
const util = require('util');
const execAsync = util.promisify(exec);

async function checkDeployment() {
    console.log('🔍 Checking deployment status...\n');
    
    try {
        // Check if AWS CLI is available
        console.log('1. Checking AWS CLI...');
        await execAsync('aws --version');
        console.log('✅ AWS CLI is available');
        
        // Check Lambda function
        console.log('\n2. Checking Lambda function...');
        try {
            const { stdout } = await execAsync('aws lambda get-function --function-name prod-command-center-dataEngineering --query "Configuration.FunctionName" --output text');
            console.log(`✅ Lambda function exists: ${stdout.trim()}`);
        } catch (error) {
            console.log('❌ Lambda function not found or AWS credentials not configured');
        }
        
        // Check API Gateway
        console.log('\n3. Checking API Gateway...');
        try {
            const { stdout } = await execAsync('aws apigateway get-rest-apis --query "items[?name==\'dataengineeringapi\'].{id:id,name:name,createdDate:createdDate}" --output table');
            console.log('✅ API Gateway found:');
            console.log(stdout);
        } catch (error) {
            console.log('❌ API Gateway not found or AWS credentials not configured');
        }
        
        // Check API Gateway resources
        console.log('\n4. Checking API Gateway resources...');
        try {
            const { stdout: apiId } = await execAsync('aws apigateway get-rest-apis --query "items[?name==\'dataengineeringapi\'].id" --output text');
            if (apiId.trim()) {
                const { stdout: resources } = await execAsync(`aws apigateway get-resources --rest-api-id ${apiId.trim()} --query "items[].{id:id,path:path,resourceMethods:resourceMethods}" --output table`);
                console.log('✅ API Gateway resources:');
                console.log(resources);
            }
        } catch (error) {
            console.log('❌ Could not retrieve API Gateway resources');
        }
        
    } catch (error) {
        console.log('❌ AWS CLI not available or not configured');
        console.log('💡 Please configure AWS credentials or install AWS CLI');
    }
    
    console.log('\n💡 Manual checks you can do:');
    console.log('1. Go to AWS Console → Lambda → Check if "prod-command-center-dataEngineering" exists');
    console.log('2. Go to AWS Console → API Gateway → Check if "dataengineeringapi" exists');
    console.log('3. Check if the API Gateway has the /redshift endpoint configured');
    console.log('4. Verify the Lambda integration is working');
}

if (require.main === module) {
    checkDeployment();
}

module.exports = { checkDeployment }; 