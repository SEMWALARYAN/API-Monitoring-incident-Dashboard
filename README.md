# Nexus Flow: Production API Monitoring & Incident Dashboard

A production-grade, highly aesthetic API Monitoring system designed for Production Support Engineering (PSE) workflows. 

## Features

1. **Robust SQL Logging**
   - Automatically stores complete endpoint telemetry in an SQLite database.
   - Tracks response times (latency), status codes, error details, and historical uptimes.
   - Database schema uses strict relations (`apis` and `logs` tables) allowing for complex querying if required.

2. **Automated Health Checker with Retry Logic**
   - Background service uses `node-cron` to ping registered APIs concurrently every 30 seconds.
   - If an endpoint times out or returns a 5xx error, the system will **automatically retry 3 times** over a 6-second window before declaring the service `DOWN`. This prevents false positives caused by micro-network blips.

3. **Intelligent Incident Root Cause Analysis (RCA)**
   - When a failure is confirmed (after 3 retries), the system automatically generates an RCA summary.
   - Example outputs: 
     - `[RCA] Failed after 3 retries. Timeout occurred after 5000ms. Possible upstream server failure or dead network node.`
     - `[RCA] Failed after 3 retries. Upstream server crash (5xx). Check cluster pod logs.`

4. **Production Export Reports**
   - You can export the raw chronological incident logs via the dashboard for reporting.
   - Available formats: **CSV** and **JSON**.

5. **Aesthetic UI & Authentication**
   - "Hollow Knight" inspired Ethereal/Glassmorphism design.
   - Full JWT/Session-based operator authentication protecting the dashboard and sensitive data.

---

## How to Run Locally

### Prerequisites
- [Node.js](https://nodejs.org/en/) installed on your machine.

### Installation
1. Install dependencies:
   ```bash
   npm install
   ```

2. Start the server:
   ```bash
   npm start
   ```

### Usage

1. Open `http://localhost:3000` in your browser.
2. You will be greeted by the Ethereal Landing Page. Click **ENTER NEXUS**.
3. **Register** a new operator account (this automatically sets up your SQLite profile).
4. Once logged in, go to the **Register Node** page (via the sidebar).
5. Add a few test APIs:
   - *Healthy API*: `https://api.github.com`
   - *Failing API*: `https://httpstat.us/500` (to see RCA generation)
   - *Timeout API*: `https://httpstat.us/200?sleep=6000` (to force a timeout failure)
6. Watch the **Architecture View** dashboard live-update. Check the **System Events** page to view chronological logs, RCA notes, and export your reports as CSV or JSON!
