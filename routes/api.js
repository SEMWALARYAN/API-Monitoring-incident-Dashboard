const express = require('express');
const router = express.Router();
const { getDB } = require('../models/db');

router.post('/add', async (req, res) => {
    const db = getDB();
    const { name, url } = req.body;
    
    if (!name || !url) {
        return res.status(400).json({ error: 'Name and URL are required' });
    }

    try {
        await db.run('INSERT INTO apis (name, url) VALUES (?, ?)', [name, url]);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
