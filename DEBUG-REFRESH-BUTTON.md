# Debugging Refresh Button Issue

## 🐛 Problem
The refresh button is not triggering the Lambda function when clicked.

## 🔍 Debugging Steps

### 1. Check Browser Console
1. Open your browser's Developer Tools (F12)
2. Go to the Console tab
3. Click the refresh button
4. Look for any error messages or API calls

### 2. Check Network Tab
1. In Developer Tools, go to the Network tab
2. Click the refresh button
3. Look for API calls to `/data-status`
4. Check if the request is being made and what response you get

### 3. Check Lambda Logs
1. Go to AWS Lambda Console
2. Find your function: `prod-command-center-dataEngineering`
3. Click on the "Monitor" tab
4. Click "View logs in CloudWatch"
5. Look for recent log entries when you click refresh

### 4. Test API Endpoints Directly
Use the test script to verify endpoints:

```bash
# Install axios if not already installed
npm install axios

# Set your API URL and run the test
export API_URL="https://your-api-gateway-url.execute-api.us-east-1.amazonaws.com/prod"
node test-api-endpoints.js
```

### 5. Check API Gateway
1. Go to AWS API Gateway Console
2. Find your API: `dataengineeringapi`
3. Check if the `/data-status` endpoint exists
4. Verify the integration is pointing to your Lambda function

## 🔧 Common Issues & Solutions

### Issue 1: API Gateway Not Updated
**Symptoms**: 404 errors when calling `/data-status`
**Solution**: The API Gateway needs to be redeployed. This should happen automatically with Amplify, but you can:
1. Go to Amplify Console
2. Trigger a new build
3. Or manually redeploy the API Gateway

### Issue 2: Lambda Function Not Being Called
**Symptoms**: No logs in CloudWatch when clicking refresh
**Solution**: Check the API Gateway integration:
1. Verify the Lambda function name is correct
2. Check if the Lambda permission allows API Gateway to invoke it

### Issue 3: CORS Issues
**Symptoms**: CORS errors in browser console
**Solution**: The CORS headers should be configured, but you can check:
1. API Gateway CORS settings
2. Lambda function response headers

### Issue 4: Environment Variables
**Symptoms**: Lambda runs but can't connect to Redshift
**Solution**: Check Lambda environment variables:
1. `REDSHIFT_HOST` should be `prod-redshift-instance.cbgfkhkxtpk8.us-east-1.redshift.amazonaws.com`
2. `REDSHIFT_PORT` should be `5439`
3. `REDSHIFT_DATABASE` should be `veritiv`
4. `REDSHIFT_SSL` should be `true`

## 📋 What to Look For

### In Browser Console:
- API request URLs
- Response status codes
- Error messages
- CORS errors

### In Lambda Logs:
- "=== LAMBDA FUNCTION TRIGGERED ===" message
- "=== DATA-STATUS ENDPOINT CALLED ===" message
- Redshift connection attempts
- Query execution logs

### In API Gateway:
- Endpoint existence
- Integration configuration
- Deployment status

## 🚀 Next Steps

1. **Check the logs first** - This will tell us if the Lambda is being called at all
2. **Test the API directly** - Use the test script to verify endpoints work
3. **Check browser network** - See if the frontend is making the right calls
4. **Verify API Gateway** - Ensure the endpoints are properly configured

Let me know what you find in the logs and we can debug further! 