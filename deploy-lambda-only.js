const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 Starting Lambda-only deployment...');

// Step 1: Install Lambda dependencies
console.log('\n📦 Step 1: Installing Lambda function dependencies...');
try {
    const lambdaPath = path.join(__dirname, 'amplify', 'backend', 'function', 'dataEngineering', 'src');
    execSync('npm install', { cwd: lambdaPath, stdio: 'inherit' });
    console.log('✅ Lambda dependencies installed');
} catch (error) {
    console.error('❌ Lambda dependencies installation failed:', error.message);
    process.exit(1);
}

// Step 2: Create Lambda deployment package using PowerShell
console.log('\n📦 Step 2: Creating Lambda deployment package...');
try {
    const lambdaPath = path.join(__dirname, 'amplify', 'backend', 'function', 'dataEngineering', 'src');
    
    // Use PowerShell to create zip file
    const zipCommand = `powershell -Command "Compress-Archive -Path '${lambdaPath}\\*' -DestinationPath '${path.join(__dirname, 'lambda-deployment-updated.zip')}' -Force"`;
    execSync(zipCommand, { stdio: 'inherit' });
    console.log('✅ Lambda deployment package created');
} catch (error) {
    console.error('❌ Lambda deployment package creation failed:', error.message);
    process.exit(1);
}

// Step 3: Check if zip file was created
console.log('\n📦 Step 3: Verifying deployment package...');
try {
    const zipPath = path.join(__dirname, 'lambda-deployment-updated.zip');
    if (fs.existsSync(zipPath)) {
        const stats = fs.statSync(zipPath);
        console.log(`✅ Deployment package created: ${zipPath} (${(stats.size / 1024 / 1024).toFixed(2)} MB)`);
    } else {
        console.error('❌ Deployment package not found');
        process.exit(1);
    }
} catch (error) {
    console.error('❌ Error verifying deployment package:', error.message);
    process.exit(1);
}

console.log('\n✅ Lambda deployment package ready!');
console.log('\n📋 Next steps:');
console.log('1. Upload the lambda-deployment-updated.zip file to AWS Lambda console');
console.log('2. Go to AWS Lambda console');
console.log('3. Find function: prod-command-center-dataEngineering');
console.log('4. Upload the zip file');
console.log('5. Test the /redshift endpoint');
console.log('\n🔍 The updated code includes:');
console.log('- Diagnostic query to see available columns');
console.log('- COALESCE function to handle different column names');
console.log('- Null checks to prevent crashes');
console.log('- Enhanced logging for debugging'); 