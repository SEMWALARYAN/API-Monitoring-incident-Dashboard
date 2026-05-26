require('dotenv').config();
const sqlite3 = require('sqlite3').verbose();
const { open } = require('sqlite');
const path = require('path');

let db;

async function initDB() {
    // For deployment (Render/Railway), use DATA_DIR if set
    const dbDir = process.env.DATA_DIR ? process.env.DATA_DIR : path.join(__dirname, '..');
    const dbPath = path.join(dbDir, 'database.sqlite');
    
    db = await open({
        filename: dbPath,
        driver: sqlite3.Database
    });

    await db.exec(`
        CREATE TABLE IF NOT EXISTS apis (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            url TEXT NOT NULL,
            status TEXT DEFAULT 'UNKNOWN',
            responseTime INTEGER DEFAULT 0,
            uptime REAL DEFAULT 100.0,
            lastChecked TEXT,
            totalChecks INTEGER DEFAULT 0,
            failedChecks INTEGER DEFAULT 0
        );

        CREATE TABLE IF NOT EXISTS logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            apiId INTEGER,
            status TEXT,
            statusCode INTEGER,
            responseTime INTEGER,
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
            errorDetails TEXT,
            FOREIGN KEY(apiId) REFERENCES apis(id)
        );

        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL
        );
    `);
    
    return db;
}

function getDB() {
    return db;
}

module.exports = { initDB, getDB };
