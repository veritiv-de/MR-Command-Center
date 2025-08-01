const AWS = require('aws-sdk');

// Configure AWS
AWS.config.update({ region: 'us-east-1' });
const logs = new AWS.CloudWatchLogs();

async function getLambdaLogs(functionName, startTime, endTime) {
    console.log(`📋 Retrieving logs for ${functionName}...`);
    
    try {
        const logGroupName = `/aws/lambda/${functionName}`;
        
        // Get log streams
        const streams = await logs.describeLogStreams({
            logGroupName,
            orderBy: 'LastEventTime',
            descending: true,
            maxItems: 10
        }).promise();
        
        const allEvents = [];
        
        for (const stream of streams.logStreams) {
            const events = await logs.filterLogEvents({
                logGroupName,
                logStreamNames: [stream.logStreamName],
                startTime,
                endTime
            }).promise();
            
            allEvents.push(...events.events);
        }
        
        // Sort by timestamp
        allEvents.sort((a, b) => a.timestamp - b.timestamp);
        
        console.log(`✅ Retrieved ${allEvents.length} log events`);
        return allEvents;
        
    } catch (error) {
        console.error('❌ Error retrieving logs:', error.message);
        throw error;
    }
}

function parseLambdaLogs(events) {
    console.log('🔍 Parsing Lambda execution logs...');
    
    const parsedLogs = [];
    
    for (const event of events) {
        try {
            const message = event.message;
            
            // Parse structured logs
            if (message.includes('START') || message.includes('END') || message.includes('REPORT')) {
                parsedLogs.push({
                    type: 'execution',
                    timestamp: new Date(event.timestamp).toISOString(),
                    message: message.trim()
                });
            } else if (message.includes('ERROR')) {
                parsedLogs.push({
                    type: 'error',
                    timestamp: new Date(event.timestamp).toISOString(),
                    message: message.trim(),
                    level: 'ERROR'
                });
            } else if (message.includes('INFO')) {
                parsedLogs.push({
                    type: 'info',
                    timestamp: new Date(event.timestamp).toISOString(),
                    message: message.trim(),
                    level: 'INFO'
                });
            } else {
                parsedLogs.push({
                    type: 'other',
                    timestamp: new Date(event.timestamp).toISOString(),
                    message: message.trim()
                });
            }
            
        } catch (error) {
            console.warn('⚠️ Could not parse log event:', event);
        }
    }
    
    return parsedLogs;
}

function formatErrorOutput(logs) {
    console.log('📊 Formatting error output...');
    
    const errors = logs.filter(log => log.type === 'error');
    
    if (errors.length === 0) {
        console.log('✅ No errors found in logs');
        return;
    }
    
    console.log(`❌ Found ${errors.length} errors:`);
    console.log('='.repeat(80));
    
    for (const error of errors) {
        console.log(`[${error.timestamp}] ${error.level}: ${error.message}`);
        console.log('-'.repeat(40));
    }
}

async function getRecentErrors(functionName, hours = 1) {
    const endTime = Date.now();
    const startTime = endTime - (hours * 60 * 60 * 1000);
    
    try {
        const events = await getLambdaLogs(functionName, startTime, endTime);
        const parsedLogs = parseLambdaLogs(events);
        formatErrorOutput(parsedLogs);
        
        return parsedLogs.filter(log => log.type === 'error');
        
    } catch (error) {
        console.error('❌ Error getting recent errors:', error.message);
        throw error;
    }
}

module.exports = {
    getLambdaLogs,
    parseLambdaLogs,
    formatErrorOutput,
    getRecentErrors
}; 