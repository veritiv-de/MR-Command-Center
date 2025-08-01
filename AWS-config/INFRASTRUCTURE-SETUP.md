# AWS Amplify Infrastructure Setup Guide - Lambda, API Gateway & Redshift

This guide provides step-by-step instructions for setting up a complete AWS Amplify backend infrastructure with Lambda functions, API Gateway, and Amazon Redshift integration.

## 🎯 Overview

This setup creates:
- **Lambda Function** with Node.js 18.x runtime and Redshift connectivity
- **API Gateway** with multiple endpoints (/hello, /redshift, /health)
- **Parameter Store** for secure credential management
- **Environment Variables** for non-sensitive configuration
- **VPC Configuration** for Lambda-Redshift connectivity

## 📋 Prerequisites

- AWS CLI configured with appropriate permissions
- Amplify CLI installed: `npm install -g @aws-amplify/cli`
- Active AWS account with access to Lambda, API Gateway, Parameter Store, and Redshift
- Redshift cluster accessible from Lambda VPC

## 🚀 Step-by-Step Setup

### Step 1: Set Up Lambda Function Infrastructure

#### 1.1 Add Lambda Function to Amplify Project

```bash
amplify add function
```

**Configuration Options:**
- Function name: `dataEngineering`
- Runtime: `Node.js 18.x`
- Template: `Hello World function`
- Advanced settings: `Yes`

#### 1.2 Configure Lambda Function Settings

After creating the function, update the CloudFormation template:

```bash
# Navigate to the function directory
cd amplify/backend/function/dataEngineering

# Edit the CloudFormation template
```

**Update `dataEngineering-cloudformation-template.json`:**

```json
{
  "AWSTemplateFormatVersion": "2010-09-09",
  "Description": "Lambda Function resource stack",
  "Parameters": {
    "lambdaExecutionRole": {
      "Type": "String",
      "Default": "arn:aws:iam::353328443169:role/service-role/hello-world-lambda-role"
    }
  },
  "Resources": {
    "LambdaFunction": {
      "Type": "AWS::Lambda::Function",
      "Properties": {
        "Handler": "index.handler",
        "FunctionName": {
          "Fn::Join": [
            "",
            [
              {
                "Ref": "env"
              },
              "-",
              {
                "Ref": "projectName"
              },
              "-",
              {
                "Ref": "functionName"
              }
            ]
          ]
        },
        "Environment": {
          "Variables": {
            "ENV": {
              "Ref": "env"
            },
            "REGION": {
              "Ref": "AWS::Region"
            },
            "REDSHIFT_HOST": "prod-redshift-instance.cbgfkhkxtpk8.us-east-1.redshift.amazonaws.com",
            "REDSHIFT_PORT": "5439",
            "REDSHIFT_DATABASE": "veritiv",
            "REDSHIFT_SSL": "true"
          }
        },
        "Role": {
          "Ref": "lambdaExecutionRole"
        },
        "Code": {
          "ZipFile": "exports.handler = async (event, context) => {\n    return {\n        statusCode: 200,\n        body: JSON.stringify('Hello from Lambda!')\n    };\n};"
        },
        "Runtime": "nodejs18.x",
        "Timeout": 900,
        "MemorySize": 10240,
        "EphemeralStorage": {
          "Size": 10240
        },
        "VpcConfig": {
          "SecurityGroupIds": ["sg-00227440fd61ff7bc"],
          "SubnetIds": ["subnet-444aee0f", "subnet-b49e7b9b"]
        },
        "Layers": []
      }
    }
  }
}
```

#### 1.3 Deploy Lambda Function

```bash
amplify push
```

### Step 2: Set Up Parameter Store for Credentials

#### 2.1 Create Parameter Store Parameters

```bash
# Create username parameter
aws ssm put-parameter \
  --name "/redshift/hackathon_username" \
  --value "aws_etl" \
  --type "String" \
  --description "Redshift database username" \
  --region us-east-1

# Create password parameter (SecureString)
aws ssm put-parameter \
  --name "/redshift/hackathon_password" \
  --value "your-secure-password-here" \
  --type "SecureString" \
  --description "Redshift database password" \
  --region us-east-1
```

#### 2.2 Verify Parameter Creation

```bash
# List parameters
aws ssm describe-parameters \
  --filters "Key=Name,Values=/redshift/" \
  --region us-east-1

# Test parameter retrieval
aws ssm get-parameter \
  --name "/redshift/hackathon_username" \
  --region us-east-1

# Test secure parameter (password will be encrypted)
aws ssm get-parameter \
  --name "/redshift/hackathon_password" \
  --with-decryption \
  --region us-east-1
```

#### 2.3 Configure IAM Permissions

Ensure your Lambda execution role has the following permissions:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "ssm:GetParameter",
        "ssm:GetParameters"
      ],
      "Resource": [
        "arn:aws:ssm:us-east-1:353328443169:parameter/redshift/*"
      ]
    },
    {
      "Effect": "Allow",
      "Action": [
        "ec2:CreateNetworkInterface",
        "ec2:DescribeNetworkInterfaces",
        "ec2:DeleteNetworkInterface"
      ],
      "Resource": "*"
    }
  ]
}
```

### Step 3: Create API Gateway with Multiple Endpoints

#### 3.1 Add API to Amplify Project

```bash
amplify add api
```

**Configuration Options:**
- Service: `REST`
- API name: `dataengineeringapi`
- Path: `/hello` (first endpoint)
- Lambda source: `Use a function in this project`
- Function: `dataEngineering`
- Restrict API access: `No`
- Additional settings: `Yes`
- Add another path: `Yes`

#### 3.2 Add Additional Endpoints

For the `/redshift` endpoint:
- Path: `/redshift`
- Lambda source: `Use a function in this project`
- Function: `dataEngineering`

For the `/health` endpoint:
- Path: `/health`
- Lambda source: `Use a function in this project`
- Function: `dataEngineering`

#### 3.3 Configure CORS and OPTIONS Methods

Update the API Gateway configuration in `amplify/backend/api/dataengineeringapi/dataengineeringapi-cloudformation-template.json`:

```json
{
  "Resources": {
    "ApiGatewayRestApi": {
      "Type": "AWS::ApiGateway::RestApi",
      "Properties": {
        "Name": "dataengineeringapi",
        "Cors": {
          "AllowMethods": "'GET,POST,OPTIONS'",
          "AllowHeaders": "'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token'",
          "AllowOrigin": "'*'"
        }
      }
    }
  }
}
```

#### 3.4 Deploy API Gateway

```bash
amplify push
```

### Step 4: Implement Lambda Function Code

#### 4.1 Create Complete Lambda Function

Replace the content in `amplify/backend/function/dataEngineering/src/index.js`:

```javascript
/**
 * @type {import('@types/aws-lambda').APIGatewayProxyHandler}
 */
const { Client } = require('pg');
const AWS = require('aws-sdk');

// Configure AWS
AWS.config.update({ region: 'us-east-1' });
const ssm = new AWS.SSM();

async function getParameter(parameterName, decrypt = false) {
    try {
        const response = await ssm.getParameter({
            Name: parameterName,
            WithDecryption: decrypt
        }).promise();
        return response.Parameter.Value;
    } catch (error) {
        console.error(`Failed to retrieve parameter ${parameterName}:`, error.message);
        throw error;
    }
}

async function createRedshiftConnection() {
    try {
        // Get credentials from Parameter Store
        const username = await getParameter('/redshift/hackathon_username');
        const password = await getParameter('/redshift/hackathon_password', true);

        // Get connection details from environment variables
        const host = process.env.REDSHIFT_HOST;
        const port = parseInt(process.env.REDSHIFT_PORT) || 5439;
        const database = process.env.REDSHIFT_DATABASE;
        const ssl = process.env.REDSHIFT_SSL !== 'false';

        console.log(`Connecting to Redshift: ${host}:${port}/${database}`);

        // Create connection
        const client = new Client({
            host,
            port,
            database,
            user: username,
            password,
            ssl
        });

        await client.connect();
        console.log("Successfully connected to Redshift");
        return client;

    } catch (error) {
        console.error("Database connection error:", error.message);
        if (error.code === 'ECONNREFUSED') {
            throw new Error("Connection refused - check host and port");
        } else if (error.code === 'ENOTFOUND') {
            throw new Error("Host not found - check hostname");
        } else if (error.code === 'ETIMEDOUT') {
            throw new Error("Connection timeout - check network connectivity");
        } else if (error.code === '28P01') {
            throw new Error("Authentication failed - check username/password");
        } else if (error.code === '3D000') {
            throw new Error("Database does not exist");
        } else {
            throw new Error(`Database connection failed: ${error.message}`);
        }
    }
}

async function executeRedshiftQuery() {
    let client = null;
    try {
        client = await createRedshiftConnection();

        const query = "select * from edm.v_dailysales_freshness";
        console.log(`Executing query: ${query}`);

        const result = await client.query(query);
        const data = result.rows;
        const columns = result.fields.map(field => field.name);

        console.log(`Query executed successfully. Rows returned: ${data.length}`);

        return {
            success: true,
            rowCount: data.length,
            columns,
            data
        };

    } catch (error) {
        console.error("Database query error:", error.message);
        if (error.code === '42P01') {
            throw new Error("Table does not exist - check table name and schema");
        } else {
            throw new Error(`Query execution failed: ${error.message}`);
        }
    } finally {
        if (client) {
            await client.end();
            console.log("Database connection closed");
        }
    }
}

function createResponse(statusCode, body, headers = {}) {
    const defaultHeaders = {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token',
        'Access-Control-Allow-Methods': 'GET,POST,OPTIONS'
    };

    return {
        statusCode,
        headers: { ...defaultHeaders, ...headers },
        body: JSON.stringify(body)
    };
}

function createErrorResponse(errorCode, message, debugInfo = null) {
    const errorBody = {
        error: {
            code: errorCode,
            message,
            timestamp: new Date().toISOString(),
            requestId: process.env.AWS_LAMBDA_REQUEST_ID || 'unknown'
        }
    };

    if (debugInfo) {
        errorBody.error.debug = debugInfo;
    }

    return createResponse(400, errorBody);
}

exports.handler = async (event, context) => {
    const startTime = new Date();
    const requestId = context.awsRequestId;

    console.log(`Request started - ID: ${requestId}, Path: ${event.path || 'unknown'}`);

    try {
        // Handle OPTIONS requests for CORS
        if (event.httpMethod === 'OPTIONS') {
            return createResponse(200, { message: "CORS preflight successful" });
        }

        // Route requests based on path
        const path = event.path || '';

        if (path === '/hello') {
            return createResponse(200, {
                message: "Hello from the backend!",
                timestamp: new Date().toISOString(),
                requestId
            });

        } else if (path === '/redshift') {
            try {
                const queryResult = await executeRedshiftQuery();
                return createResponse(200, {
                    message: "Redshift query executed successfully!",
                    timestamp: new Date().toISOString(),
                    requestId,
                    ...queryResult,
                    debug: {
                        connectionHost: process.env.REDSHIFT_HOST,
                        connectionPort: process.env.REDSHIFT_PORT,
                        database: process.env.REDSHIFT_DATABASE,
                        user: await getParameter('/redshift/hackathon_username')
                    }
                });
            } catch (error) {
                console.error(`Redshift query failed: ${error.message}`);
                return createErrorResponse(
                    "REDSHIFT_ERROR",
                    `Redshift query failed: ${error.message}`,
                    { path, requestId }
                );
            }

        } else if (path === '/health') {
            return createResponse(200, {
                status: "healthy",
                timestamp: new Date().toISOString(),
                requestId,
                services: {
                    lambda: "operational",
                    parameter_store: "operational"
                }
            });

        } else {
            return createErrorResponse(
                "NOT_FOUND",
                `Endpoint ${path} not found`,
                { availableEndpoints: ["/hello", "/redshift", "/health"] }
            );
        }

    } catch (error) {
        console.error(`Unexpected error: ${error.message}`);
        console.error(`Stack trace: ${error.stack}`);

        return createErrorResponse(
            "INTERNAL_ERROR",
            "Internal server error",
            {
                path: event.path || 'unknown',
                requestId,
                error: error.message
            }
        );

    } finally {
        const endTime = new Date();
        const duration = (endTime - startTime) / 1000;
        console.log(`Request completed - ID: ${requestId}, Duration: ${duration}s`);
    }
};
```

#### 4.2 Update Function Dependencies

Create `amplify/backend/function/dataEngineering/src/package.json`:

```json
{
  "name": "dataengineering",
  "version": "2.0.0",
  "description": "Lambda function for Data Engineering Command Center API",
  "main": "index.js",
  "license": "Apache-2.0",
  "dependencies": {
    "pg": "^8.11.3",
    "aws-sdk": "^2.1450.0"
  },
  "devDependencies": {
    "@types/aws-lambda": "^8.10.92"
  }
}
```

### Step 5: Configure Environment Variables

#### 5.1 Set Lambda Environment Variables

```bash
# Set environment variables in Amplify Console
amplify console function
```

Or manually in AWS Lambda Console:
1. Go to Lambda Console
2. Select your function (`dataEngineering-main`)
3. Go to Configuration → Environment variables
4. Add the following variables:
   - `REDSHIFT_HOST`: `prod-redshift-instance.cbgfkhkxtpk8.us-east-1.redshift.amazonaws.com`
   - `REDSHIFT_PORT`: `5439`
   - `REDSHIFT_DATABASE`: `veritiv`
   - `REDSHIFT_SSL`: `true`

#### 5.2 Set Frontend Environment Variables

In Amplify Console:
1. Go to App settings → Environment variables
2. Add: `REACT_APP_API_URL` (will be auto-populated after deployment)

#### 5.3 Deploy All Changes

```bash
amplify push
```

## 🧪 Testing

### Test API Endpoints

```bash
# Get your API Gateway URL
API_URL=$(aws cloudformation describe-stacks \
  --stack-name amplify-dataengineeringcommandcenter-dev \
  --query 'Stacks[0].Outputs[?OutputKey==`ApiGatewayRestApiURL`].OutputValue' \
  --output text)

# Test hello endpoint
curl -X GET "${API_URL}/hello"

# Test redshift endpoint
curl -X GET "${API_URL}/redshift"

# Test health endpoint
curl -X GET "${API_URL}/health"
```

### Test Parameter Store Access

```bash
# Test parameter retrieval from Lambda
aws lambda invoke \
  --function-name dataEngineering-main \
  --payload '{"path": "/health"}' \
  response.json

cat response.json
```

## 🔍 Troubleshooting

### Common Issues

1. **Lambda Package Size Too Large**
   - Use Lambda layers for dependencies
   - Optimize imports and remove unused code
   - Monitor deployment package size

2. **VPC Configuration Issues**
   - Verify security group allows outbound to Redshift (port 5439)
   - Check subnet configuration
   - Ensure Lambda has proper IAM permissions for VPC

3. **Parameter Store Access Denied**
   - Verify IAM role has `ssm:GetParameter` permissions
   - Check parameter names and regions
   - Test parameter access manually

4. **Redshift Connection Issues**
   - Verify cluster is accessible from Lambda VPC
   - Check security group rules
   - Test credentials manually

## 📊 Monitoring

### CloudWatch Logs

```bash
# View Lambda logs
aws logs describe-log-groups --log-group-name-prefix "/aws/lambda/dataEngineering"

# Get recent log events
aws logs filter-log-events \
  --log-group-name "/aws/lambda/dataEngineering-main" \
  --start-time $(date -d '1 hour ago' +%s)000
```

### API Gateway Monitoring

```bash
# Get API Gateway metrics
aws cloudwatch get-metric-statistics \
  --namespace AWS/ApiGateway \
  --metric-name Count \
  --dimensions Name=ApiName,Value=dataengineeringapi \
  --start-time $(date -d '1 hour ago' --iso-8601=seconds) \
  --end-time $(date --iso-8601=seconds) \
  --period 300 \
  --statistics Sum
```

## 🧹 Cleanup

To remove all resources:

```bash
# Delete all Amplify resources
amplify delete

# Delete Parameter Store parameters
aws ssm delete-parameter --name "/redshift/hackathon_username"
aws ssm delete-parameter --name "/redshift/hackathon_password"
```

## 📚 Next Steps

After completing this setup:
1. Configure the build pipeline (see `DEPLOYMENT-PIPELINE.md`)
2. Set up monitoring and alerting
3. Implement additional API endpoints as needed
4. Add authentication and authorization
5. Set up CI/CD pipeline for automated deployments 