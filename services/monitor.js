const cron = require('node-cron');
const axios = require('axios');
const { getDB } = require('../models/db');

async function checkApi(api, retryCount = 0) {
    const db = getDB();
    const startTime = Date.now();
    let status = 'DOWN';
    let statusCode = null;
    let errorDetails = null;
    let responseTime = 0;

    try {
        const response = await axios.get(api.url, { timeout: 5000 });
        responseTime = Date.now() - startTime;
        statusCode = response.status;
        
        if (statusCode >= 200 && statusCode < 300) {
            status = 'UP';
            errorDetails = 'OK';
        } else {
            errorDetails = `HTTP ${statusCode}`;
        }
    } catch (error) {
        responseTime = Date.now() - startTime;
        if (error.response) {
            statusCode = error.response.status;
            errorDetails = `HTTP ${statusCode}`;
        } else if (error.code === 'ECONNABORTED') {
            errorDetails = 'Timeout';
        } else {
            errorDetails = error.message;
        }
    }

    // Retry Logic: If it fails, retry up to 3 times before logging an incident
    if (status === 'DOWN' && retryCount < 2) {
        console.log(`[WARN] ${api.url} failed. Retrying... (${retryCount + 1}/3)`);
        await new Promise(resolve => setTimeout(resolve, 2000));
        return await checkApi(api, retryCount + 1);
    }

    // Generate RCA (Root Cause Analysis) Note if DOWN
    if (status === 'DOWN') {
        const rcaPrefix = retryCount >= 2 ? `[RCA] Failed after 3 retries. ` : `[RCA] `;
        if (errorDetails.includes('Timeout')) {
            errorDetails = `${rcaPrefix}Timeout occurred after 5000ms. Possible upstream server failure or dead network node.`;
        } else if (statusCode >= 500) {
            errorDetails = `${rcaPrefix}Upstream server crash (5xx). Check cluster pod logs.`;
        } else if (statusCode >= 400) {
            errorDetails = `${rcaPrefix}Client error (${statusCode}). Invalid credentials or bad request format.`;
        } else {
            errorDetails = `${rcaPrefix}${errorDetails}. Service unreachable or DNS failure.`;
        }
        
        // Trigger Webhook if it's the final retry
        if (retryCount === 2 && process.env.WEBHOOK_URL) {
            try {
                await axios.post(process.env.WEBHOOK_URL, {
                    content: `🚨 **CRITICAL INCIDENT**: ${api.name} (${api.url}) is DOWN!\n**RCA**: ${errorDetails}`
                });
            } catch(e) {
                console.error('Failed to send webhook alert:', e.message);
            }
        }
    }

    const totalChecks = api.totalChecks + 1;
    const failedChecks = status === 'DOWN' ? api.failedChecks + 1 : api.failedChecks;
    const uptime = ((totalChecks - failedChecks) / totalChecks) * 100;
    
    // SQLite uses UTC for CURRENT_TIMESTAMP, let's use JS ISO string
    const lastChecked = new Date().toISOString();

    await db.run(`
        UPDATE apis 
        SET status = ?, responseTime = ?, uptime = ?, lastChecked = ?, totalChecks = ?, failedChecks = ?
        WHERE id = ?
    `, [status, responseTime, uptime.toFixed(2), lastChecked, totalChecks, failedChecks, api.id]);

    await db.run(`
        INSERT INTO logs (apiId, status, statusCode, responseTime, errorDetails)
        VALUES (?, ?, ?, ?, ?)
    `, [api.id, status, statusCode, responseTime, errorDetails]);

    console.log(`[MONITOR] ${api.name} (${api.url}) -> ${status} in ${responseTime}ms`);
}

function startMonitoring() {
    // Run every 30 seconds
    cron.schedule('*/30 * * * * *', async () => {
        const db = getDB();
        if (!db) return;
        
        const apis = await db.all('SELECT * FROM apis');
        for (const api of apis) {
            checkApi(api); // Concurrent execution
        }
    });
    console.log('Started API Monitoring service (30s interval)');
}

module.exports = { startMonitoring };
