const AWS = require('aws-sdk');

// Configure AWS
AWS.config.update({ region: 'us-east-1' });
const amplify = new AWS.Amplify();

async function updateAmplifyEnvironmentVariables(apiUrl) {
    console.log('🔧 Updating Amplify Console environment variables...');
    
    try {
        // Get Amplify apps
        const apps = await amplify.listApps().promise();
        const app = apps.apps.find(a => a.name.includes('dataengineeringcommandcenter') || a.name.includes('spiritverve'));
        
        if (!app) {
            throw new Error('Amplify app not found');
        }
        
        console.log(`📋 Found Amplify app: ${app.name}`);
        
        // Get branches
        const branches = await amplify.listBranches({
            appId: app.appId
        }).promise();
        
        const mainBranch = branches.branches.find(b => b.branchName === 'main' || b.branchName === 'master');
        
        if (!mainBranch) {
            throw new Error('Main branch not found');
        }
        
        console.log(`📋 Found branch: ${mainBranch.branchName}`);
        
        // Update environment variables
        await amplify.updateBranch({
            appId: app.appId,
            branchName: mainBranch.branchName,
            environmentVariables: {
                REACT_APP_API_URL: apiUrl
            }
        }).promise();
        
        console.log('✅ Environment variables updated successfully');
        
        // Trigger rebuild
        await amplify.startJob({
            appId: app.appId,
            branchName: mainBranch.branchName,
            jobType: 'RELEASE'
        }).promise();
        
        console.log('🚀 Rebuild triggered');
        
    } catch (error) {
        console.error('❌ Error updating Amplify environment:', error.message);
        throw error;
    }
}

async function main() {
    const apiUrl = process.env.REACT_APP_API_URL;
    
    if (!apiUrl) {
        console.error('❌ REACT_APP_API_URL not set');
        process.exit(1);
    }
    
    try {
        await updateAmplifyEnvironmentVariables(apiUrl);
        console.log('🎉 Amplify environment update completed');
    } catch (error) {
        console.error('💥 Amplify environment update failed:', error.message);
        process.exit(1);
    }
}

if (require.main === module) {
    main();
}

module.exports = { updateAmplifyEnvironmentVariables }; 