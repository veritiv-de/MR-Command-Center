const { execSync } = require('child_process');

console.log('🔧 Setting up Amplify environment variables...');

// Environment variables needed for the Lambda function
const envVars = {
  'REDSHIFT_HOST': 'prod-redshift-instance.cbgfkhkxtpk8.us-east-1.redshift.amazonaws.com',
  'REDSHIFT_PORT': '5439',
  'REDSHIFT_DATABASE': 'veritiv',
  'REDSHIFT_SSL': 'true',
  'ENV': 'prod',
  'REGION': 'us-east-1'
};

console.log('\n📋 Required Environment Variables:');
Object.entries(envVars).forEach(([key, value]) => {
  console.log(`   ${key}: ${value}`);
});

console.log('\n🚀 To set these in Amplify Console:');
console.log('1. Go to your Amplify Console');
console.log('2. Navigate to your app');
console.log('3. Go to "App settings" → "Environment variables"');
console.log('4. Add each variable above');
console.log('5. Save and redeploy');

console.log('\n🔗 Or use AWS CLI (if you have access):');
console.log('aws amplify update-app --app-id YOUR_APP_ID --environment-variables \\');
Object.entries(envVars).forEach(([key, value], index) => {
  const comma = index < Object.keys(envVars).length - 1 ? ',' : '';
  console.log(`  ${key}=${value}${comma}`);
});

console.log('\n⚠️  Important Notes:');
console.log('- These variables are for the Lambda function');
console.log('- The frontend will automatically get the API URL');
console.log('- After setting variables, trigger a new build in Amplify');
console.log('- The API Gateway will be updated with new endpoints');

console.log('\n✅ Environment variables setup guide completed!'); 