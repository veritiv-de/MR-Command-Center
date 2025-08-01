#!/bin/bash

echo "🔧 Building Lambda function..."

# Navigate to the function directory
cd "$(dirname "$0")"

# Create build directory
mkdir -p build

# Copy source code
echo "📁 Copying source code..."
cp src/index.js build/
cp src/package.json build/

# Install dependencies
echo "📦 Installing dependencies..."
cd build
npm install --production

# Create deployment package
echo "📦 Creating deployment package..."
zip -r ../function.zip .

echo "✅ Lambda function built successfully!"
echo "📁 Deployment package: function.zip" 