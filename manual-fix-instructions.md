# Manual Fix for Lambda Permissions Issue

## Problem
The API Gateway is getting a 500 error because it doesn't have permission to assume the Lambda execution role.

## Solution: Update IAM Role Trust Policy

### Step 1: Go to IAM Console
1. **Go to AWS Console** → **IAM**
2. **Click "Roles"** in the left sidebar
3. **Search for**: `service-role/hello-world-lambda-role`
4. **Click on the role**

### Step 2: Update Trust Policy
1. **Click "Trust relationships" tab**
2. **Click "Edit trust policy"**
3. **Replace the current policy** with this:

```json
{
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
}
```

4. **Click "Update policy"**

### Step 3: Test the Endpoint
1. **Go back to API Gateway Console**
2. **Navigate to your API** → **Resources** → **/redshift** → **GET**
3. **Click "Test" tab**
4. **Click "Test" button**

## Expected Result
You should now see:
- **Status**: 200
- **Response body**: JSON data from your Lambda function
- **No more 500 errors**

## Alternative: Use AWS CLI (if credentials are configured)
```bash
node fix-lambda-permissions.js
```

## What This Fixes
- Allows API Gateway to assume the Lambda execution role
- Enables proper communication between API Gateway and Lambda
- Resolves the "Internal server error" you were seeing 