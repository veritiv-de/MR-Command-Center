#!/bin/bash

echo "🔧 Adding Lambda trigger manually..."

# Get the API Gateway ID
API_ID=$(aws apigateway get-rest-apis --query "items[?name=='dataengineeringapi'].id" --output text)

if [ -z "$API_ID" ]; then
    echo "❌ API Gateway not found"
    exit 1
fi

echo "📋 Found API Gateway ID: $API_ID"

# Function name
FUNCTION_NAME="prod-command-center-dataEngineering"

# Add Lambda permissions for each endpoint
echo "📦 Adding Lambda permissions..."

# Remove existing permissions first (if they exist)
aws lambda remove-permission --function-name $FUNCTION_NAME --statement-id apigateway-hello 2>/dev/null || echo "No existing permission for /hello"
aws lambda remove-permission --function-name $FUNCTION_NAME --statement-id apigateway-health 2>/dev/null || echo "No existing permission for /health"
aws lambda remove-permission --function-name $FUNCTION_NAME --statement-id apigateway-redshift 2>/dev/null || echo "No existing permission for /redshift"
aws lambda remove-permission --function-name $FUNCTION_NAME --statement-id apigateway-data-status 2>/dev/null || echo "No existing permission for /data-status"
aws lambda remove-permission --function-name $FUNCTION_NAME --statement-id apigateway-config-get 2>/dev/null || echo "No existing permission for /config"
aws lambda remove-permission --function-name $FUNCTION_NAME --statement-id apigateway-config-post 2>/dev/null || echo "No existing permission for /config"

# Add new permissions
aws lambda add-permission --function-name $FUNCTION_NAME --statement-id apigateway-hello --action lambda:InvokeFunction --principal apigateway.amazonaws.com --source-arn arn:aws:execute-api:us-east-1:353328443169:$API_ID/*/GET/hello
aws lambda add-permission --function-name $FUNCTION_NAME --statement-id apigateway-health --action lambda:InvokeFunction --principal apigateway.amazonaws.com --source-arn arn:aws:execute-api:us-east-1:353328443169:$API_ID/*/GET/health
aws lambda add-permission --function-name $FUNCTION_NAME --statement-id apigateway-redshift --action lambda:InvokeFunction --principal apigateway.amazonaws.com --source-arn arn:aws:execute-api:us-east-1:353328443169:$API_ID/*/GET/redshift
aws lambda add-permission --function-name $FUNCTION_NAME --statement-id apigateway-data-status --action lambda:InvokeFunction --principal apigateway.amazonaws.com --source-arn arn:aws:execute-api:us-east-1:353328443169:$API_ID/*/GET/data-status
aws lambda add-permission --function-name $FUNCTION_NAME --statement-id apigateway-config-get --action lambda:InvokeFunction --principal apigateway.amazonaws.com --source-arn arn:aws:execute-api:us-east-1:353328443169:$API_ID/*/GET/config
aws lambda add-permission --function-name $FUNCTION_NAME --statement-id apigateway-config-post --action lambda:InvokeFunction --principal apigateway.amazonaws.com --source-arn arn:aws:execute-api:us-east-1:353328443169:$API_ID/*/POST/config

echo "✅ Lambda permissions added successfully!"
echo "🔍 API Gateway URL: https://$API_ID.execute-api.us-east-1.amazonaws.com/prod"
echo "🔍 Lambda function: $FUNCTION_NAME"

# Test the connection
echo "🧪 Testing API connection..."
curl -s "https://$API_ID.execute-api.us-east-1.amazonaws.com/prod/hello" | jq . || echo "❌ API test failed" 