#!/bin/bash

echo "🚀 Starting backend deployment..."

# Set up Parameter Store parameters
echo "📦 Setting up Parameter Store parameters..."
aws ssm put-parameter --name "/redshift/hackathon_username" --value "aws_etl" --type "String" --description "Redshift database username" --overwrite
aws ssm put-parameter --name "/redshift/hackathon_password" --value "your-secure-password-here" --type "SecureString" --description "Redshift database password" --overwrite

# Install Lambda dependencies
echo "📦 Installing Lambda function dependencies..."
cd amplify/backend/function/dataEngineering/src
npm install
cd ../../../../../

# Create Lambda deployment package
echo "📦 Creating Lambda deployment package..."
cd amplify/backend/function/dataEngineering/src
zip -r ../../../../../lambda-deployment.zip .
cd ../../../../../

# Deploy Lambda function
echo "📦 Deploying Lambda function..."
FUNCTION_NAME="prod-command-center-dataEngineering"

# Try to create the function, if it exists, update it
aws lambda create-function \
  --function-name $FUNCTION_NAME \
  --runtime nodejs18.x \
  --role arn:aws:iam::353328443169:role/service-role/hello-world-lambda-role \
  --handler index.handler \
  --zip-file fileb://lambda-deployment.zip \
  --timeout 900 \
  --memory-size 10240 \
  --environment Variables='{ENV=prod,REGION=us-east-1,REDSHIFT_HOST=prod-redshift-instance.cbgfkhkxtpk8.us-east-1.redshift.amazonaws.com,REDSHIFT_PORT=5439,REDSHIFT_DATABASE=veritiv,REDSHIFT_SSL=true}' \
  --vpc-config SecurityGroupIds=sg-00227440fd61ff7bc,SubnetIds=subnet-444aee0f,subnet-b49e7b9b || \
aws lambda update-function-code --function-name $FUNCTION_NAME --zip-file fileb://lambda-deployment.zip

# Check if API Gateway already exists
echo "📦 Checking for existing API Gateway..."
EXISTING_API=$(aws apigateway get-rest-apis --query "items[?name=='dataengineeringapi'].id" --output text)

if [ -z "$EXISTING_API" ]; then
    echo "📦 Creating new API Gateway..."
    API_ID=$(aws apigateway create-rest-api --name dataengineeringapi --description "Data Engineering API" --query 'id' --output text)
    ROOT_ID=$(aws apigateway get-resources --rest-api-id $API_ID --query 'items[0].id' --output text)
    
    # Create /hello endpoint
    HELLO_ID=$(aws apigateway create-resource --rest-api-id $API_ID --parent-id $ROOT_ID --path-part hello --query 'id' --output text)
    aws apigateway put-method --rest-api-id $API_ID --resource-id $HELLO_ID --http-method GET --authorization-type NONE
    aws apigateway put-integration --rest-api-id $API_ID --resource-id $HELLO_ID --http-method GET --type AWS_PROXY --integration-http-method POST --uri arn:aws:apigateway:us-east-1:lambda:path/2015-03-31/functions/arn:aws:lambda:us-east-1:353328443169:function:$FUNCTION_NAME/invocations
    
    # Create /health endpoint
    HEALTH_ID=$(aws apigateway create-resource --rest-api-id $API_ID --parent-id $ROOT_ID --path-part health --query 'id' --output text)
    aws apigateway put-method --rest-api-id $API_ID --resource-id $HEALTH_ID --http-method GET --authorization-type NONE
    aws apigateway put-integration --rest-api-id $API_ID --resource-id $HEALTH_ID --http-method GET --type AWS_PROXY --integration-http-method POST --uri arn:aws:apigateway:us-east-1:lambda:path/2015-03-31/functions/arn:aws:lambda:us-east-1:353328443169:function:$FUNCTION_NAME/invocations
    
    # Create /redshift endpoint
    REDSHIFT_ID=$(aws apigateway create-resource --rest-api-id $API_ID --parent-id $ROOT_ID --path-part redshift --query 'id' --output text)
    aws apigateway put-method --rest-api-id $API_ID --resource-id $REDSHIFT_ID --http-method GET --authorization-type NONE
    aws apigateway put-integration --rest-api-id $API_ID --resource-id $REDSHIFT_ID --http-method GET --type AWS_PROXY --integration-http-method POST --uri arn:aws:apigateway:us-east-1:lambda:path/2015-03-31/functions/arn:aws:lambda:us-east-1:353328443169:function:$FUNCTION_NAME/invocations
    
    # Create /data-status endpoint
    DATA_STATUS_ID=$(aws apigateway create-resource --rest-api-id $API_ID --parent-id $ROOT_ID --path-part data-status --query 'id' --output text)
    aws apigateway put-method --rest-api-id $API_ID --resource-id $DATA_STATUS_ID --http-method GET --authorization-type NONE
    aws apigateway put-integration --rest-api-id $API_ID --resource-id $DATA_STATUS_ID --http-method GET --type AWS_PROXY --integration-http-method POST --uri arn:aws:apigateway:us-east-1:lambda:path/2015-03-31/functions/arn:aws:lambda:us-east-1:353328443169:function:$FUNCTION_NAME/invocations
    
    # Create /config endpoint (GET and POST)
    CONFIG_ID=$(aws apigateway create-resource --rest-api-id $API_ID --parent-id $ROOT_ID --path-part config --query 'id' --output text)
    aws apigateway put-method --rest-api-id $API_ID --resource-id $CONFIG_ID --http-method GET --authorization-type NONE
    aws apigateway put-integration --rest-api-id $API_ID --resource-id $CONFIG_ID --http-method GET --type AWS_PROXY --integration-http-method POST --uri arn:aws:apigateway:us-east-1:lambda:path/2015-03-31/functions/arn:aws:lambda:us-east-1:353328443169:function:$FUNCTION_NAME/invocations
    aws apigateway put-method --rest-api-id $API_ID --resource-id $CONFIG_ID --http-method POST --authorization-type NONE
    aws apigateway put-integration --rest-api-id $API_ID --resource-id $CONFIG_ID --http-method POST --type AWS_PROXY --integration-http-method POST --uri arn:aws:apigateway:us-east-1:lambda:path/2015-03-31/functions/arn:aws:lambda:us-east-1:353328443169:function:$FUNCTION_NAME/invocations
    
    # Deploy API
    aws apigateway create-deployment --rest-api-id $API_ID --stage-name prod
    
    # Add Lambda permission for each endpoint
    echo "📦 Adding Lambda permissions..."
    aws lambda add-permission --function-name $FUNCTION_NAME --statement-id apigateway-hello --action lambda:InvokeFunction --principal apigateway.amazonaws.com --source-arn arn:aws:execute-api:us-east-1:353328443169:$API_ID/*/GET/hello
    aws lambda add-permission --function-name $FUNCTION_NAME --statement-id apigateway-health --action lambda:InvokeFunction --principal apigateway.amazonaws.com --source-arn arn:aws:execute-api:us-east-1:353328443169:$API_ID/*/GET/health
    aws lambda add-permission --function-name $FUNCTION_NAME --statement-id apigateway-redshift --action lambda:InvokeFunction --principal apigateway.amazonaws.com --source-arn arn:aws:execute-api:us-east-1:353328443169:$API_ID/*/GET/redshift
    aws lambda add-permission --function-name $FUNCTION_NAME --statement-id apigateway-data-status --action lambda:InvokeFunction --principal apigateway.amazonaws.com --source-arn arn:aws:execute-api:us-east-1:353328443169:$API_ID/*/GET/data-status
    aws lambda add-permission --function-name $FUNCTION_NAME --statement-id apigateway-config-get --action lambda:InvokeFunction --principal apigateway.amazonaws.com --source-arn arn:aws:execute-api:us-east-1:353328443169:$API_ID/*/GET/config
    aws lambda add-permission --function-name $FUNCTION_NAME --statement-id apigateway-config-post --action lambda:InvokeFunction --principal apigateway.amazonaws.com --source-arn arn:aws:execute-api:us-east-1:353328443169:$API_ID/*/POST/config
    
else
    echo "📦 Using existing API Gateway: $EXISTING_API"
    API_ID=$EXISTING_API
    
    # Update Lambda permissions for existing API
    echo "📦 Updating Lambda permissions for existing API..."
    aws lambda add-permission --function-name $FUNCTION_NAME --statement-id apigateway-hello --action lambda:InvokeFunction --principal apigateway.amazonaws.com --source-arn arn:aws:execute-api:us-east-1:353328443169:$API_ID/*/GET/hello 2>/dev/null || echo "Permission already exists for /hello"
    aws lambda add-permission --function-name $FUNCTION_NAME --statement-id apigateway-health --action lambda:InvokeFunction --principal apigateway.amazonaws.com --source-arn arn:aws:execute-api:us-east-1:353328443169:$API_ID/*/GET/health 2>/dev/null || echo "Permission already exists for /health"
    aws lambda add-permission --function-name $FUNCTION_NAME --statement-id apigateway-redshift --action lambda:InvokeFunction --principal apigateway.amazonaws.com --source-arn arn:aws:execute-api:us-east-1:353328443169:$API_ID/*/GET/redshift 2>/dev/null || echo "Permission already exists for /redshift"
    aws lambda add-permission --function-name $FUNCTION_NAME --statement-id apigateway-data-status --action lambda:InvokeFunction --principal apigateway.amazonaws.com --source-arn arn:aws:execute-api:us-east-1:353328443169:$API_ID/*/GET/data-status 2>/dev/null || echo "Permission already exists for /data-status"
    aws lambda add-permission --function-name $FUNCTION_NAME --statement-id apigateway-config-get --action lambda:InvokeFunction --principal apigateway.amazonaws.com --source-arn arn:aws:execute-api:us-east-1:353328443169:$API_ID/*/GET/config 2>/dev/null || echo "Permission already exists for /config"
    aws lambda add-permission --function-name $FUNCTION_NAME --statement-id apigateway-config-post --action lambda:InvokeFunction --principal apigateway.amazonaws.com --source-arn arn:aws:execute-api:us-east-1:353328443169:$API_ID/*/POST/config 2>/dev/null || echo "Permission already exists for /config"
fi

# Store API Gateway URL for frontend
echo "📡 API Gateway URL: https://$API_ID.execute-api.us-east-1.amazonaws.com/prod"
echo "API_GATEWAY_URL=https://$API_ID.execute-api.us-east-1.amazonaws.com/prod" > .env

# Cleanup
rm -f lambda-deployment.zip

echo "✅ Backend deployment completed successfully!"
echo "🔍 Lambda function: $FUNCTION_NAME"
echo "🔍 API Gateway ID: $API_ID"
echo "🔍 API Gateway URL: https://$API_ID.execute-api.us-east-1.amazonaws.com/prod" 