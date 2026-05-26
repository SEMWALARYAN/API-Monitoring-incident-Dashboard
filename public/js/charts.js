document.addEventListener('DOMContentLoaded', async () => {
    // 1. Fetch real historical data from SQLite
    let logs = [];
    try {
        const res = await fetch('/export/logs/json');
        logs = await res.json();
    } catch(e) {
        console.error('Failed to fetch logs for chart');
    }

    // 2. Process data for Chart.js
    const recentLogs = logs.slice(0, 30).reverse();
    const labels = recentLogs.map(l => new Date(l.timestamp + 'Z').toLocaleTimeString());
    const dataPoints = recentLogs.map(l => l.responseTime);

    // Main Latency Chart
    const ctx = document.getElementById('latencyChart');
    if (ctx) {
        new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels.length ? labels : ['10:00', '10:05', '10:10', '10:15', '10:20', '10:25', '10:30'],
                datasets: [{
                    label: 'Global Latency (ms)',
                    data: dataPoints.length ? dataPoints : [45, 52, 48, 61, 55, 49, 42],
                    borderColor: '#4ade80',
                    backgroundColor: 'rgba(74, 222, 128, 0.1)',
                    borderWidth: 2,
                    tension: 0.4,
                    fill: true,
                    pointBackgroundColor: '#000',
                    pointBorderColor: '#4ade80',
                    pointRadius: 3,
                    pointHoverRadius: 5
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        mode: 'index',
                        intersect: false,
                        backgroundColor: 'rgba(0,0,0,0.8)',
                        titleFont: { family: 'JetBrains Mono' },
                        bodyFont: { family: 'JetBrains Mono' }
                    }
                },
                scales: {
                    x: {
                        display: false,
                        grid: { display: false }
                    },
                    y: {
                        display: true,
                        grid: {
                            color: 'rgba(255,255,255,0.05)',
                            drawBorder: false
                        },
                        ticks: {
                            color: 'rgba(255,255,255,0.4)',
                            font: { family: 'JetBrains Mono', size: 10 }
                        }
                    }
                },
                interaction: {
                    mode: 'nearest',
                    axis: 'x',
                    intersect: false
                }
            }
        });
    }

    // Sparklines (simplified)
    document.querySelectorAll('.sparkline').forEach(canvas => {
        const val = parseInt(canvas.getAttribute('data-val')) || 50;
        // Generate pseudo-historical data ending in current value
        const data = [val*1.2, val*0.8, val*1.5, val*0.9, val*1.1, val];
        
        new Chart(canvas, {
            type: 'line',
            data: {
                labels: ['1','2','3','4','5','6'],
                datasets: [{
                    data: data,
                    borderColor: val > 200 ? '#f87171' : '#a3a3a3',
                    borderWidth: 1.5,
                    tension: 0.3,
                    pointRadius: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false }, tooltip: { enabled: false } },
                scales: { x: { display: false }, y: { display: false } },
                layout: { padding: 0 }
            }
        });
    });
});
