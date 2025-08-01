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

        const client = new Client({
            host: host,
            port: port,
            database: database,
            user: username,
            password: password,
            ssl: ssl ? { rejectUnauthorized: false } : false
        });

        await client.connect();
        return client;
    } catch (error) {
        console.error('Failed to create Redshift connection:', error.message);
        throw error;
    }
}

exports.handler = async (event, context) => {
    console.log('Event:', JSON.stringify(event, null, 2));
    
    const path = event.path;
    const httpMethod = event.httpMethod;
    
    try {
        // Handle different endpoints
        if (path === '/hello' || path === '/hello/') {
            return {
                statusCode: 200,
                headers: {
                    'Access-Control-Allow-Origin': '*',
                    'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token',
                    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS'
                },
                body: JSON.stringify({
                    message: 'Hello from Lambda!',
                    timestamp: new Date().toISOString(),
                    path: path,
                    method: httpMethod
                })
            };
        }
        
        if (path === '/health' || path === '/health/') {
            return {
                statusCode: 200,
                headers: {
                    'Access-Control-Allow-Origin': '*',
                    'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token',
                    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS'
                },
                body: JSON.stringify({
                    status: 'healthy',
                    timestamp: new Date().toISOString(),
                    environment: process.env.ENV,
                    region: process.env.REGION
                })
            };
        }
        
        if (path === '/redshift' || path === '/redshift/') {
            let client;
            try {
                client = await createRedshiftConnection();
                
                // Test query
                const result = await client.query('SELECT current_timestamp as server_time, version() as redshift_version');
                
                return {
                    statusCode: 200,
                    headers: {
                        'Access-Control-Allow-Origin': '*',
                        'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token',
                        'Access-Control-Allow-Methods': 'GET,POST,OPTIONS'
                    },
                    body: JSON.stringify({
                        message: 'Redshift connection successful',
                        data: result.rows[0],
                        timestamp: new Date().toISOString()
                    })
                };
            } finally {
                if (client) {
                    await client.end();
                }
            }
        }
        
        // Default response for unknown paths
        return {
            statusCode: 404,
            headers: {
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token',
                'Access-Control-Allow-Methods': 'GET,POST,OPTIONS'
            },
            body: JSON.stringify({
                message: 'Endpoint not found',
                availableEndpoints: ['/hello', '/health', '/redshift'],
                path: path
            })
        };
        
    } catch (error) {
        console.error('Lambda execution error:', error);
        
        return {
            statusCode: 500,
            headers: {
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token',
                'Access-Control-Allow-Methods': 'GET,POST,OPTIONS'
            },
            body: JSON.stringify({
                message: 'Internal server error',
                error: error.message,
                timestamp: new Date().toISOString()
            })
        };
    }
}; 