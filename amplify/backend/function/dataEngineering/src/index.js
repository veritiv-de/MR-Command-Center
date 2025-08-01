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

async function getDataStatus() {
    let client;
    try {
        client = await createRedshiftConnection();
        
        // Execute the query to get data freshness information with common column name variations
        const query = `
            SELECT 
                COALESCE(table_name, table_nm, tbl_name, name, table_nm) as table_name,
                COALESCE(last_load_time, last_load_dt, load_time, last_updated, load_dt) as last_load_time,
                current_timestamp as current_time,
                EXTRACT(EPOCH FROM (current_timestamp - COALESCE(last_load_time, last_load_dt, load_time, last_updated, load_dt)))/3600 as hours_since_load
            FROM edm.v_dailysales_freshness
            ORDER BY COALESCE(table_name, table_nm, tbl_name, name, table_nm)
        `;
        
        console.log('Executing query:', query);
        const result = await client.query(query);
        
        // Transform the results to match the expected frontend format
        const dataSources = result.rows.map((row, index) => {
            const hoursSinceLoad = parseFloat(row.hours_since_load) || 0;
            const slaThreshold = 1; // Default 1 hour SLA
            
            let status = 'unknown';
            if (row.last_load_time) {
                status = hoursSinceLoad <= slaThreshold ? 'fresh' : 'stale';
            }
            
            // Add null checks for table_name
            const tableName = row.table_name || 'unknown_table';
            const displayName = tableName ? tableName.replace('acquisition.', '').replace(/_/g, ' ').toUpperCase() : 'UNKNOWN TABLE';
            
            return {
                id: index + 1,
                tableName: tableName,
                displayName: displayName,
                status: status,
                lastLoaded: row.last_load_time ? row.last_load_time.toISOString() : null,
                slaCutoff: row.last_load_time ? new Date(row.last_load_time.getTime() + slaThreshold * 60 * 60 * 1000).toISOString() : null,
                notes: status === 'fresh' ? 'N/A' : 'Data may be stale',
                trendPercentage: status === 'fresh' ? 95 : 45
            };
        });
        
        return dataSources;
        
    } finally {
        if (client) {
            await client.end();
        }
    }
}

async function getConfig() {
    // For now, return a default configuration
    // In a real implementation, this would come from DynamoDB
    return [
        {
            id: 1,
            tableName: 'acquisition.arjay_sales',
            displayName: 'Arjay',
            slaThreshold: 24,
            trackingEnabled: true
        },
        {
            id: 2,
            tableName: 'acquisition.ops_data',
            displayName: 'OPS',
            slaThreshold: 2,
            trackingEnabled: true
        },
        {
            id: 3,
            tableName: 'acquisition.pax_orders',
            displayName: 'PAX',
            slaThreshold: 1,
            trackingEnabled: true
        },
        {
            id: 4,
            tableName: 'acquisition.ampac_inventory',
            displayName: 'AMPAC',
            slaThreshold: 1,
            trackingEnabled: true
        },
        {
            id: 5,
            tableName: 'acquisition.vivabox_sales',
            displayName: 'Vivabox',
            slaThreshold: 1,
            trackingEnabled: true
        },
        {
            id: 6,
            tableName: 'acquisition.veritiv_core',
            displayName: 'Veritiv',
            slaThreshold: 1,
            trackingEnabled: false
        }
    ];
}

exports.handler = async (event, context) => {
    console.log('=== LAMBDA FUNCTION TRIGGERED ===');
    console.log('Event:', JSON.stringify(event, null, 2));
    console.log('Context:', JSON.stringify(context, null, 2));
    
    const path = event.path;
    const httpMethod = event.httpMethod;
    
    console.log(`Processing request: ${httpMethod} ${path}`);
    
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
            console.log('=== REDSHIFT ENDPOINT CALLED ===');
            let client;
            try {
                console.log('Starting Redshift connection...');
                client = await createRedshiftConnection();
                
                // First, let's see what columns are actually available in the view
                const describeQuery = `SELECT * FROM edm.v_dailysales_freshness LIMIT 1`;
                console.log('Executing describe query:', describeQuery);
                const describeResult = await client.query(describeQuery);
                console.log('Available columns from SELECT *:', Object.keys(describeResult.rows[0] || {}));
                console.log('Sample row data:', JSON.stringify(describeResult.rows[0], null, 2));
                
                // Execute the data freshness query with common column name variations
                const query = `
                    SELECT 
                        COALESCE(table_name, table_nm, tbl_name, name, table_nm) as table_name,
                        COALESCE(last_load_time, last_load_dt, load_time, last_updated, load_dt) as last_load_time,
                        current_timestamp as current_time,
                        EXTRACT(EPOCH FROM (current_timestamp - COALESCE(last_load_time, last_load_dt, load_time, last_updated, load_dt)))/3600 as hours_since_load
                    FROM edm.v_dailysales_freshness
                    ORDER BY COALESCE(table_name, table_nm, tbl_name, name, table_nm)
                `;
                
                console.log('Executing query:', query);
                const result = await client.query(query);
                console.log('Query executed successfully, rows returned:', result.rows.length);
                console.log('First row data:', JSON.stringify(result.rows[0], null, 2));
                
                // Transform the results to match the expected frontend format
                const dataSources = result.rows.map((row, index) => {
                    const hoursSinceLoad = parseFloat(row.hours_since_load) || 0;
                    const slaThreshold = 1; // Default 1 hour SLA
                    
                    let status = 'unknown';
                    if (row.last_load_time) {
                        status = hoursSinceLoad <= slaThreshold ? 'fresh' : 'stale';
                    }
                    
                    // Add null checks for table_name
                    const tableName = row.table_name || 'unknown_table';
                    const displayName = tableName ? tableName.replace('acquisition.', '').replace(/_/g, ' ').toUpperCase() : 'UNKNOWN TABLE';
                    
                    return {
                        id: index + 1,
                        tableName: tableName,
                        displayName: displayName,
                        status: status,
                        lastLoaded: row.last_load_time ? row.last_load_time.toISOString() : null,
                        slaCutoff: row.last_load_time ? new Date(row.last_load_time.getTime() + slaThreshold * 60 * 60 * 1000).toISOString() : null,
                        notes: status === 'fresh' ? 'N/A' : 'Data may be stale',
                        trendPercentage: status === 'fresh' ? 95 : 45
                    };
                });
                
                console.log('Returning data sources:', JSON.stringify(dataSources, null, 2));
                
                return {
                    statusCode: 200,
                    headers: {
                        'Access-Control-Allow-Origin': '*',
                        'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token',
                        'Access-Control-Allow-Methods': 'GET,POST,OPTIONS'
                    },
                    body: JSON.stringify(dataSources)
                };
            } catch (error) {
                console.error('Error in /redshift endpoint:', error);
                return {
                    statusCode: 500,
                    headers: {
                        'Access-Control-Allow-Origin': '*',
                        'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token',
                        'Access-Control-Allow-Methods': 'GET,POST,OPTIONS'
                    },
                    body: JSON.stringify({
                        message: 'Failed to get data from Redshift',
                        error: error.message,
                        timestamp: new Date().toISOString()
                    })
                };
            } finally {
                if (client) {
                    await client.end();
                }
            }
        }
        
        // NEW: Data status endpoint
        if (path === '/data-status' || path === '/data-status/') {
            console.log('=== DATA-STATUS ENDPOINT CALLED ===');
            try {
                console.log('Starting getDataStatus() function...');
                const dataSources = await getDataStatus();
                console.log('getDataStatus() completed successfully');
                console.log('Returning data sources:', JSON.stringify(dataSources, null, 2));
                
                return {
                    statusCode: 200,
                    headers: {
                        'Access-Control-Allow-Origin': '*',
                        'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token',
                        'Access-Control-Allow-Methods': 'GET,POST,OPTIONS'
                    },
                    body: JSON.stringify(dataSources)
                };
            } catch (error) {
                console.error('Error getting data status:', error);
                return {
                    statusCode: 500,
                    headers: {
                        'Access-Control-Allow-Origin': '*',
                        'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token',
                        'Access-Control-Allow-Methods': 'GET,POST,OPTIONS'
                    },
                    body: JSON.stringify({
                        message: 'Failed to get data status',
                        error: error.message,
                        timestamp: new Date().toISOString()
                    })
                };
            }
        }
        
        // NEW: Configuration endpoints
        if (path === '/config' || path === '/config/') {
            if (httpMethod === 'GET') {
                const config = await getConfig();
                
                return {
                    statusCode: 200,
                    headers: {
                        'Access-Control-Allow-Origin': '*',
                        'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token',
                        'Access-Control-Allow-Methods': 'GET,POST,OPTIONS'
                    },
                    body: JSON.stringify(config)
                };
            } else if (httpMethod === 'POST') {
                // For now, just return success
                // In a real implementation, this would save to DynamoDB
                return {
                    statusCode: 200,
                    headers: {
                        'Access-Control-Allow-Origin': '*',
                        'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token',
                        'Access-Control-Allow-Methods': 'GET,POST,OPTIONS'
                    },
                    body: JSON.stringify({
                        success: true,
                        message: 'Configuration saved successfully',
                        timestamp: new Date().toISOString()
                    })
                };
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
                availableEndpoints: ['/hello', '/health', '/redshift', '/data-status', '/config'],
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