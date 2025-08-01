const AWS = require('aws-sdk');

// Configure AWS
AWS.config.update({ region: 'us-east-1' });
const ssm = new AWS.SSM();

async function setupParameters() {
    try {
        console.log('Setting up Parameter Store parameters...');

        // Create username parameter
        await ssm.putParameter({
            Name: '/redshift/hackathon_username',
            Value: 'aws_etl',
            Type: 'String',
            Description: 'Redshift database username',
            Overwrite: true
        }).promise();
        console.log('✅ Created username parameter');

        // Create password parameter (SecureString)
        await ssm.putParameter({
            Name: '/redshift/hackathon_password',
            Value: 'your-secure-password-here', // Replace with actual password
            Type: 'SecureString',
            Description: 'Redshift database password',
            Overwrite: true
        }).promise();
        console.log('✅ Created password parameter');

        // Verify parameters
        const params = await ssm.describeParameters({
            Filters: [{
                Key: 'Name',
                Values: ['/redshift/']
            }]
        }).promise();

        console.log('📋 Parameter Store parameters:');
        params.Parameters.forEach(param => {
            console.log(`  - ${param.Name} (${param.Type})`);
        });

        console.log('✅ Parameter Store setup completed successfully!');
    } catch (error) {
        console.error('❌ Error setting up parameters:', error.message);
        throw error;
    }
}

// Run the setup
setupParameters().catch(console.error); 