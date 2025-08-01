const fs = require('fs');
const path = require('path');

function verifyBuild() {
    console.log('🔍 Verifying build artifacts...');
    
    const buildDir = path.join(process.cwd(), 'build');
    
    // Check if build directory exists
    if (!fs.existsSync(buildDir)) {
        throw new Error('Build directory not found');
    }
    
    console.log('✅ Build directory exists');
    
    // Check for essential files
    const essentialFiles = [
        'index.html',
        'static/js/main.js',
        'static/css/main.css'
    ];
    
    for (const file of essentialFiles) {
        const filePath = path.join(buildDir, file);
        if (!fs.existsSync(filePath)) {
            throw new Error(`Essential file missing: ${file}`);
        }
        console.log(`✅ Found: ${file}`);
    }
    
    // Check build size
    const buildSize = getDirectorySize(buildDir);
    console.log(`📊 Build size: ${(buildSize / 1024 / 1024).toFixed(2)} MB`);
    
    if (buildSize > 50 * 1024 * 1024) { // 50MB limit
        console.warn('⚠️ Build size is large, consider optimization');
    }
    
    console.log('🎉 Build verification completed successfully');
}

function getDirectorySize(dirPath) {
    let totalSize = 0;
    
    const files = fs.readdirSync(dirPath);
    
    for (const file of files) {
        const filePath = path.join(dirPath, file);
        const stats = fs.statSync(filePath);
        
        if (stats.isDirectory()) {
            totalSize += getDirectorySize(filePath);
        } else {
            totalSize += stats.size;
        }
    }
    
    return totalSize;
}

if (require.main === module) {
    verifyBuild();
}

module.exports = { verifyBuild }; 