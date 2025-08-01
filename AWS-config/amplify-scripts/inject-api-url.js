const fs = require('fs');
const path = require('path');
const { getApiGatewayUrl } = require('./extract-api-url');

async function injectApiUrlIntoFrontend() {
    console.log('🔧 Auto-injecting API Gateway URL into frontend...');
    
    try {
        // Get the API Gateway URL
        const apiUrl = await getApiGatewayUrl();
        console.log(`📋 API Gateway URL: ${apiUrl}`);
        
        // Set the environment variable for the build process
        process.env.REACT_APP_API_URL = apiUrl;
        
        // Update the .env file
        const envPath = path.join(process.cwd(), '.env');
        const envContent = `# Auto-generated environment variables
# This file is updated during the build process

# API Gateway URL (auto-injected from CloudFormation outputs)
REACT_APP_API_URL=${apiUrl}

# Build-time variables
REACT_APP_BUILD_TIME=${new Date().toISOString()}
REACT_APP_VERSION=${process.env.npm_package_version || '1.0.0'}
REACT_APP_ENVIRONMENT=${process.env.NODE_ENV || 'production'}
`;
        
        fs.writeFileSync(envPath, envContent);
        console.log('✅ Updated .env file with API Gateway URL');
        
        // Also update the public/index.html with a meta tag for additional access
        const indexPath = path.join(process.cwd(), 'public', 'index.html');
        if (fs.existsSync(indexPath)) {
            let htmlContent = fs.readFileSync(indexPath, 'utf8');
            
            // Check if meta tag already exists
            if (!htmlContent.includes('REACT_APP_API_URL')) {
                // Add meta tag in the head section
                const metaTag = `    <meta name="api-url" content="${apiUrl}">\n`;
                htmlContent = htmlContent.replace('</head>', `${metaTag}</head>`);
                
                fs.writeFileSync(indexPath, htmlContent);
                console.log('✅ Added API URL meta tag to index.html');
            } else {
                console.log('ℹ️ API URL meta tag already exists in index.html');
            }
        }
        
        // Create a runtime configuration file that can be accessed by the React app
        const configPath = path.join(process.cwd(), 'public', 'config.js');
        const configContent = `// Runtime configuration for React app
// This file is auto-generated during build process
window.APP_CONFIG = {
    API_URL: '${apiUrl}',
    BUILD_TIME: '${new Date().toISOString()}',
    VERSION: '${process.env.npm_package_version || '1.0.0'}',
    ENVIRONMENT: '${process.env.NODE_ENV || 'production'}'
};
console.log('App configuration loaded:', window.APP_CONFIG);
`;
        
        fs.writeFileSync(configPath, configContent);
        console.log('✅ Created runtime config file: public/config.js');
        
        // Update index.html to include the config script
        if (fs.existsSync(indexPath)) {
            let htmlContent = fs.readFileSync(indexPath, 'utf8');
            
            // Check if config script already exists
            if (!htmlContent.includes('config.js')) {
                // Add script tag before closing body tag
                const scriptTag = `    <script src="%PUBLIC_URL%/config.js"></script>\n`;
                htmlContent = htmlContent.replace('</body>', `${scriptTag}</body>`);
                
                fs.writeFileSync(indexPath, htmlContent);
                console.log('✅ Added config script to index.html');
            } else {
                console.log('ℹ️ Config script already exists in index.html');
            }
        }
        
        // Log the injection summary
        console.log('📊 API URL Injection Summary:');
        console.log(`- Environment Variable: REACT_APP_API_URL=${apiUrl}`);
        console.log(`- .env File: Updated`);
        console.log(`- Meta Tag: Added to index.html`);
        console.log(`- Runtime Config: Created public/config.js`);
        console.log(`- Script Tag: Added to index.html`);
        
        console.log('🎉 API Gateway URL successfully injected into frontend');
        
    } catch (error) {
        console.error('❌ Error injecting API URL into frontend:', error.message);
        
        // Fallback: try to use existing environment variable
        const existingApiUrl = process.env.REACT_APP_API_URL;
        if (existingApiUrl) {
            console.log(`⚠️ Using existing REACT_APP_API_URL: ${existingApiUrl}`);
        } else {
            console.error('💥 No API URL available and injection failed');
            throw error;
        }
    }
}

// Also provide a function to validate the injection
function validateApiUrlInjection() {
    console.log('🔍 Validating API URL injection...');
    
    const envPath = path.join(process.cwd(), '.env');
    const configPath = path.join(process.cwd(), 'public', 'config.js');
    const indexPath = path.join(process.cwd(), 'public', 'index.html');
    
    let validationResults = {
        envFile: false,
        configFile: false,
        metaTag: false,
        scriptTag: false
    };
    
    // Check .env file
    if (fs.existsSync(envPath)) {
        const envContent = fs.readFileSync(envPath, 'utf8');
        if (envContent.includes('REACT_APP_API_URL=')) {
            validationResults.envFile = true;
            console.log('✅ .env file contains REACT_APP_API_URL');
        }
    }
    
    // Check config.js file
    if (fs.existsSync(configPath)) {
        const configContent = fs.readFileSync(configPath, 'utf8');
        if (configContent.includes('API_URL:')) {
            validationResults.configFile = true;
            console.log('✅ config.js file contains API_URL');
        }
    }
    
    // Check index.html for meta tag
    if (fs.existsSync(indexPath)) {
        const htmlContent = fs.readFileSync(indexPath, 'utf8');
        if (htmlContent.includes('name="api-url"')) {
            validationResults.metaTag = true;
            console.log('✅ index.html contains API URL meta tag');
        }
        if (htmlContent.includes('config.js')) {
            validationResults.scriptTag = true;
            console.log('✅ index.html contains config script');
        }
    }
    
    const allValid = Object.values(validationResults).every(result => result);
    
    if (allValid) {
        console.log('🎉 All API URL injection validations passed');
    } else {
        console.warn('⚠️ Some API URL injection validations failed:', validationResults);
    }
    
    return validationResults;
}

if (require.main === module) {
    injectApiUrlIntoFrontend()
        .then(() => {
            validateApiUrlInjection();
        })
        .catch(error => {
            console.error('💥 API URL injection failed:', error.message);
            process.exit(1);
        });
}

module.exports = { 
    injectApiUrlIntoFrontend, 
    validateApiUrlInjection 
}; 