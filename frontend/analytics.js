const API = 'http://localhost:3000/api/v1';

// Restrict page access locally
Auth.requireRole('SUPER_ADMIN', 'STATION_MASTER');

async function initAnalytics() {
  try {
    const res = await fetch(`${API}/analytics/summary`, {
      headers: Auth.getHeaders()
    });

    if (!res.ok) throw new Error('Failed to load analytics summary');
    const { data } = await res.json();

    renderBusiestPlatforms(data.busiest_platforms);
    renderForecastChart(data.hourly_footfall);
    renderHeatmap(data.heatmap);

  } catch (err) {
    console.error('Analytics initialization failed:', err);
  }
}

function renderBusiestPlatforms(platforms) {
  const container = document.getElementById('busiestContainer');
  
  if (!platforms || platforms.length === 0) {
    container.innerHTML = `<p style="color:#6b7280; font-size:14px; text-align:center; padding: 20px 0;">No platform metrics available.</p>`;
    return;
  }

  container.innerHTML = platforms.map(p => {
    const pct = Math.min(100, Math.round((p.current_count / p.max_capacity) * 100));
    let color = '#10b981';
    if (pct > 85) color = '#ef4444';
    else if (pct > 50) color = '#f59e0b';

    return `
      <div class="platform-row">
        <div>
          <div style="font-weight:600; font-size:14px;">Platform ${p.platform_number}</div>
          <div class="progress-bar-container">
            <div class="progress-bar-fill" style="width: ${pct}%; background: ${color};"></div>
          </div>
        </div>
        <div style="text-align:right;">
          <div style="font-weight:700; font-size:16px;">${p.current_count}</div>
          <div style="font-size:11px; color:#6b7280;">${pct}% capacity</div>
        </div>
      </div>
    `;
  }).join('');
}

function renderForecastChart(hourlyData) {
  const ctx = document.getElementById('forecastChart').getContext('2d');
  
  Chart.defaults.color = '#9ca3af';
  Chart.defaults.font.family = 'Inter';

  new Chart(ctx, {
    type: 'line',
    data: {
      labels: hourlyData.map(d => d.hour),
      datasets: [
        {
          label: 'Actual Footfall',
          data: hourlyData.map(d => d.actual),
          borderColor: '#7c8cf8',
          backgroundColor: 'rgba(124, 140, 248, 0.05)',
          borderWidth: 3,
          tension: 0.3,
          fill: true
        },
        {
          label: 'Predicted Forecast',
          data: hourlyData.map(d => d.forecast),
          borderColor: '#f59e0b',
          borderWidth: 2,
          borderDash: [5, 5],
          tension: 0.3,
          fill: false
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { labels: { boxWidth: 12 } }
      },
      scales: {
        x: { grid: { color: '#1e2538' } },
        y: { grid: { color: '#1e2538' }, beginAtZero: true }
      }
    }
  });
}

function renderHeatmap(heatmapData) {
  const container = document.getElementById('heatmapContainer');
  
  // Render Monday, Wednesday, Friday, Sunday rows (matching Y-axis labels)
  const rowsToRender = ['Mon', 'Wed', 'Fri', 'Sun'];
  let html = '';

  rowsToRender.forEach(day => {
    html += `<div class="heatmap-grid">`;
    
    // Fetch data for this day
    const dayCells = heatmapData.filter(h => h.day === day);
    
    dayCells.forEach(cell => {
      let densityClass = 'color-low';
      if (cell.value > 65) densityClass = 'color-high';
      else if (cell.value > 35) densityClass = 'color-med';
      
      html += `
        <div class="heatmap-cell ${densityClass}" title="${cell.day} ${cell.time} — ${cell.value}% density">
          ${cell.value}%
        </div>
      `;
    });
    
    html += `</div>`;
  });

  container.innerHTML = html;
}

// ── Export CSV Logic ───────────────────────────────────
document.getElementById('exportBtn').addEventListener('click', async () => {
  try {
    const res = await fetch(`${API}/analytics/export`, {
      headers: Auth.getHeaders()
    });

    if (!res.ok) throw new Error('Export failed');
    const blob = await res.blob();
    
    // Create direct browser download trigger
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.style.display = 'none';
    a.href = url;
    a.download = 'mumbai_local_scan_history.csv';
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);

  } catch (err) {
    console.error('CSV download error:', err);
    alert('Failed to export CSV data.');
  }
});

// Boot up
initAnalytics();
