const fs = require('fs');
const path = require('path');

function setupEnvironmentVariables() {
    console.log('🔧 Setting up environment variables...');
    
    const envPath = path.join(process.cwd(), '.env');
    const envContent = `# Environment variables for React app
# This file is auto-generated during build process

# API Gateway URL (will be populated by inject-api-url.js)
REACT_APP_API_URL=${process.env.REACT_APP_API_URL || ''}

# Build-time variables
REACT_APP_BUILD_TIME=${new Date().toISOString()}
REACT_APP_VERSION=${process.env.npm_package_version || '1.0.0'}
REACT_APP_ENVIRONMENT=${process.env.NODE_ENV || 'production'}
`;

    try {
        fs.writeFileSync(envPath, envContent);
        console.log('✅ Environment variables file created/updated');
        
        // Log current environment
        console.log('📊 Current environment variables:');
        console.log(`- REACT_APP_API_URL: ${process.env.REACT_APP_API_URL || 'NOT SET (will be injected)'}`);
        console.log(`- NODE_ENV: ${process.env.NODE_ENV || 'NOT SET'}`);
        console.log(`- Build Time: ${new Date().toISOString()}`);
        
    } catch (error) {
        console.error('❌ Error setting up environment variables:', error.message);
        throw error;
    }
}

if (require.main === module) {
    setupEnvironmentVariables();
}

module.exports = { setupEnvironmentVariables }; 