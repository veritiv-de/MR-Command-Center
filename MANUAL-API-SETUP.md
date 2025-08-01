# Manual API Gateway Setup Guide

## 🚨 Problem
The `/data-status` and `/config` endpoints are missing from your API Gateway, which is why the refresh button isn't working.

## 🔧 Solution Options

### Option 1: Automated Script (Recommended)
If you have AWS CLI access, run:
```bash
node force-api-deploy.js
```

### Option 2: Manual Console Setup

#### Step 1: Create /data-status Resource
1. Go to [API Gateway Console](https://console.aws.amazon.com/apigateway/)
2. Select your API: `dataengineeringapi`
3. Click "Create Resource"
4. Resource Name: `data-status`
5. Resource Path: `data-status`
6. Click "Create Resource"

#### Step 2: Add GET Method to /data-status
1. Select the `/data-status` resource
2. Click "Create Method"
3. Method: `GET`
4. Integration type: `Lambda Function`
5. Lambda Function: `prod-command-center-dataEngineering`
6. Click "Save"

#### Step 3: Create /config Resource
1. Go back to root resource `/`
2. Click "Create Resource"
3. Resource Name: `config`
4. Resource Path: `config`
5. Click "Create Resource"

#### Step 4: Add GET Method to /config
1. Select the `/config` resource
2. Click "Create Method"
3. Method: `GET`
4. Integration type: `Lambda Function`
5. Lambda Function: `prod-command-center-dataEngineering`
6. Click "Save"

#### Step 5: Add POST Method to /config
1. Select the `/config` resource
2. Click "Create Method"
3. Method: `POST`
4. Integration type: `Lambda Function`
5. Lambda Function: `prod-command-center-dataEngineering`
6. Click "Save"

#### Step 6: Deploy the API
1. Click "Actions" dropdown
2. Select "Deploy API"
3. Deployment stage: `prod`
4. Click "Deploy"

## 🧪 Test the Endpoints

After deployment, test these URLs:
- `https://7jo3d3ycjl.execute-api.us-east-1.amazonaws.com/prod/data-status`
- `https://7jo3d3ycjl.execute-api.us-east-1.amazonaws.com/prod/config`

## ✅ Expected Result

Once the endpoints are created and deployed:
1. The refresh button should trigger the Lambda function
2. You should see logs in CloudWatch when clicking refresh
3. The dashboard should show real data from Redshift

## 🔍 Verification

To verify the endpoints are working:
1. Check API Gateway console - you should see `/data-status` and `/config` in the resources list
2. Test the URLs directly in your browser
3. Check Lambda logs in CloudWatch when clicking refresh 