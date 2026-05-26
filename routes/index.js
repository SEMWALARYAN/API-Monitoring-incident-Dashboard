const express = require('express');
const router = express.Router();
const { getDB } = require('../models/db');

function timeAgo(dateString) {
    if (!dateString) return 'Never';
    const seconds = Math.floor((new Date() - new Date(dateString)) / 1000);
    if (seconds < 60) return seconds + 's ago';
    if (seconds < 3600) return Math.floor(seconds / 60) + 'm ago';
    if (seconds < 86400) return Math.floor(seconds / 3600) + 'h ago';
    return Math.floor(seconds / 86400) + 'd ago';
}

function requireAuth(req, res, next) {
    if (!req.session.userId) {
        return res.redirect('/welcome');
    }
    next();
}

router.get('/welcome', (req, res) => {
    if (req.session.userId) return res.redirect('/');
    res.render('welcome', { pageTitle: 'Welcome' });
});

router.get('/login', (req, res) => {
    if (req.session.userId) return res.redirect('/');
    res.render('login', { pageTitle: 'Sign In' });
});

router.get('/', requireAuth, async (req, res) => {
    const db = getDB();
    let apis = await db.all('SELECT * FROM apis');
    
    apis = apis.map(api => ({
        ...api,
        lastCheckedText: timeAgo(api.lastChecked),
        errors: api.failedChecks
    }));

    const total = apis.length;
    const up = apis.filter(a => a.status === 'UP').length;
    const down = apis.filter(a => a.status === 'DOWN').length;
    const avgResponse = total > 0 ? Math.floor(apis.reduce((sum, a) => sum + a.responseTime, 0) / total) : 0;

    res.render('index', { 
        pageTitle: 'Architecture View', 
        currentPath: '/',
        apiList: apis,
        stats: { total, up, down, avgResponse }
    });
});

router.get('/api-details', requireAuth, async (req, res) => {
    const db = getDB();
    let apis = await db.all('SELECT * FROM apis');
    
    apis = apis.map(api => ({
        ...api,
        lastCheckedText: timeAgo(api.lastChecked),
        errors: api.failedChecks
    }));

    res.render('api-details', { 
        pageTitle: 'Node Health', 
        currentPath: '/api-details',
        apiList: apis
    });
});

router.get('/incidents', requireAuth, async (req, res) => {
    const db = getDB();
    const filterStatus = req.query.status;
    let query = `
        SELECT logs.*, apis.name as apiName, apis.url as apiUrl 
        FROM logs 
        JOIN apis ON logs.apiId = apis.id 
    `;
    let params = [];
    
    if (filterStatus && filterStatus !== 'ALL') {
        query += ` WHERE logs.status = ? `;
        params.push(filterStatus.toUpperCase());
    }
    
    query += ` ORDER BY logs.timestamp DESC LIMIT 100`;
    
    const logs = await db.all(query, params);

    const incidents = logs.map(log => {
        const d = new Date(log.timestamp + 'Z'); // SQLite CURRENT_TIMESTAMP is UTC
        return {
            time: d.toLocaleString(),
            apiName: log.apiName,
            apiUrl: log.apiUrl,
            status: log.status,
            statusCode: log.statusCode,
            responseTime: log.responseTime,
            errorDetails: log.errorDetails
        };
    });

    res.render('incidents', { 
        pageTitle: 'System Events', 
        currentPath: '/incidents',
        incidents: incidents
    });
});

router.get('/add-api', requireAuth, (req, res) => {
    res.render('add-api', { 
        pageTitle: 'Register Node', 
        currentPath: '/add-api' 
    });
});

// Export Logs CSV
router.get('/export/logs', requireAuth, async (req, res) => {
    const db = getDB();
    const logs = await db.all(`
        SELECT logs.*, apis.name 
        FROM logs 
        JOIN apis ON logs.apiId = apis.id 
        ORDER BY timestamp DESC
    `);
    
    let csv = 'ID,API Name,Status,Status Code,Response Time (ms),Timestamp,Error Details\n';
    logs.forEach(l => {
        csv += `${l.id},${l.name},${l.status},${l.statusCode || ''},${l.responseTime},${l.timestamp},"${l.errorDetails || ''}"\n`;
    });

    res.header('Content-Type', 'text/csv');
    res.attachment('incidents.csv');
    return res.send(csv);
});

// Export Logs JSON
router.get('/export/logs/json', requireAuth, async (req, res) => {
    const db = getDB();
    const logs = await db.all(`
        SELECT logs.*, apis.name 
        FROM logs 
        JOIN apis ON logs.apiId = apis.id 
        ORDER BY timestamp DESC
    `);

    res.header('Content-Type', 'application/json');
    res.attachment('incidents.json');
    return res.send(JSON.stringify(logs, null, 2));
});

module.exports = router;
