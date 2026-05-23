const API = 'http://localhost:3000/api/v1';

// Set up UI based on Auth user
document.getElementById('navEmail').textContent = Auth.user.email;
document.getElementById('navRole').textContent = Auth.user.role.replace('_', ' ');
document.getElementById('navInitials').textContent = Auth.user.email.substring(0, 2).toUpperCase();

// Show settings link if super admin
if (Auth.user.role === 'SUPER_ADMIN') {
  document.getElementById('settingsLink').style.display = 'flex';
}

// Logout handler
document.getElementById('logoutBtn').addEventListener('click', Auth.logout);

let currentStationId = null;

// Main rendering function
async function initDashboard() {
  try {
    const isSuper = Auth.user.role === 'SUPER_ADMIN';

    if (isSuper && !currentStationId) {
      // Fetch all stations for selector
      const sRes = await fetch(`${API}/stations`, { headers: Auth.getHeaders() });
      if (sRes.ok) {
        const { data: stations } = await sRes.json();
        const select = document.getElementById('stationSelect');
        select.innerHTML = stations.map(s => `<option value="${s.id}">${s.name}</option>`).join('');
        select.style.display = 'block';
        document.getElementById('stationTitle').style.display = 'none';

        // Listen for station changes
        select.addEventListener('change', async (e) => {
          currentStationId = e.target.value;
          await loadStationData(currentStationId);
        });

        // Set default selected station
        if (stations.length > 0) {
          currentStationId = stations[0].id;
        }
      }
    }

    await loadStationData(currentStationId);

    // Fetch and render DB alerts
    await fetchAlerts();
    
    // Connect to WebSockets for live alerts
    setupSockets();

  } catch (err) {
    console.error('Dashboard init error:', err);
    document.getElementById('platformsContainer').innerHTML = `<p style="color:#f87171;">Error loading data.</p>`;
  }
}

async function loadStationData(stationId) {
  try {
    const url = stationId ? `${API}/platforms?station_id=${stationId}` : `${API}/platforms`;
    const res = await fetch(url, {
      headers: Auth.getHeaders()
    });
    
    if (!res.ok) throw new Error('Failed to load platforms');
    const { data } = await res.json();
    
    if (!stationId) {
      document.getElementById('stationTitle').textContent = `${data.station_name} Station`;
    }
    
    renderPlatforms(data.platforms);
    renderStats(data.platforms);
    renderChart();
  } catch (err) {
    console.error('Load station data error:', err);
  }
}

function renderPlatforms(platforms) {
  const container = document.getElementById('platformsContainer');
  container.innerHTML = '';
  
  platforms.forEach(p => {
    const pct = Math.min(100, Math.round((p.current_count / p.max_capacity) * 100));
    
    let statusClass = 'status-normal';
    let bgClass = 'bg-normal';
    if (p.status === 'CRITICAL') { statusClass = 'status-critical'; bgClass = 'bg-critical'; }
    else if (p.status === 'MODERATE') { statusClass = 'status-moderate'; bgClass = 'bg-moderate'; }

    container.innerHTML += `
      <div class="platform-card" style="cursor:pointer;" onclick="window.location.href='platform.html?id=${p.id}'">
        <div class="p-header">
          <div class="p-number"><i class="ti ti-train"></i> Platform ${p.platform_number}</div>
          <div class="p-status ${statusClass}">${p.status}</div>
        </div>
        <div class="p-count">${p.current_count} <span class="p-capacity">/ ${p.max_capacity} cap</span></div>
        <div class="progress-bg">
          <div class="progress-fill ${bgClass}" style="width: ${pct}%;"></div>
        </div>
      </div>
    `;
  });
}

function renderStats(platforms) {
  let totalCount = 0;
  let criticalCount = 0;

  platforms.forEach(p => {
    totalCount += p.current_count;
    if (p.status === 'CRITICAL') {
      criticalCount++;
    }
  });

  document.getElementById('totalPassCount').textContent = totalCount.toLocaleString();
  document.getElementById('criticalCount').textContent = criticalCount;
}

// ── Alerts System (Feature 7) ──────────────────────────

async function fetchAlerts() {
  try {
    const res = await fetch(`${API}/alerts`, { headers: Auth.getHeaders() });
    if (!res.ok) return;
    const { data } = await res.json();
    renderAlerts(data);
  } catch (err) {
    console.error('Failed to fetch alerts:', err);
  }
}

function renderAlerts(alerts) {
  const alertContainer = document.getElementById('alertsContainer');
  
  if (!alerts || alerts.length === 0) {
    alertContainer.innerHTML = `
      <div style="text-align:center; padding: 20px 0;">
        <i class="ti ti-check" style="font-size:32px; color:#10b981; margin-bottom:12px; display:block;"></i>
        <p style="color:#6b7280; font-size:14px;">All systems operating normally.</p>
      </div>
    `;
    return;
  }

  alertContainer.innerHTML = alerts.map(a => {
    const isAck = a.status === 'ACKNOWLEDGED';
    const bg = isAck ? 'rgba(245, 158, 11, 0.1)' : 'rgba(239, 68, 68, 0.1)';
    const color = isAck ? '#f59e0b' : '#ef4444';
    const icon = isAck ? 'ti-shield-check' : 'ti-alert-triangle';
    
    // Format relative time (naive)
    const minsAgo = Math.floor((new Date() - new Date(a.created_at)) / 60000);
    const timeStr = minsAgo === 0 ? 'Just now' : `${minsAgo}m ago`;

    return `
      <div class="alert-item" style="opacity: ${isAck ? '0.6' : '1'};">
        <div class="alert-icon" style="background: ${bg}; color: ${color};"><i class="ti ${icon}"></i></div>
        <div class="alert-content" style="flex:1;">
          <p><strong style="color:#e8eaf0;">Platform ${a.platform_number} Critical</strong></p>
          <p>${a.message}</p>
          <div class="alert-time">${timeStr}</div>
        </div>
        ${!isAck ? `<button onclick="acknowledgeAlert('${a.id}')" style="align-self:center; background:#1e2d4d; border:1px solid #2d3a5e; color:#7c8cf8; padding:6px 12px; border-radius:6px; cursor:pointer; font-size:12px; font-weight:600;">Acknowledge</button>` 
                 : `<div style="align-self:center; font-size:11px; color:#10b981;"><i class="ti ti-check"></i> Ack'd</div>`}
      </div>
    `;
  }).join('');
}

async function acknowledgeAlert(alertId) {
  try {
    await fetch(`${API}/alerts/${alertId}/acknowledge`, {
      method: 'PUT',
      headers: Auth.getHeaders()
    });
    // Socket will broadcast the update, but we can re-fetch proactively
    fetchAlerts();
  } catch (err) {
    console.error('Acknowledge failed:', err);
  }
}

function setupSockets() {
  const socket = io('http://localhost:3000', { withCredentials: true });
  
  socket.on('connect', () => console.log('Dashboard connected to WebSocket'));
  
  // When scan routes insert a new alert or someone acknowledges an alert
  socket.on('new_alert', fetchAlerts);
  socket.on('alert_updated', fetchAlerts);
  
  // Update live stats if scan hits
  socket.on('scan_update', () => {
    // Re-fetch platforms to update dashboard numbers
    loadStationData(currentStationId);
  });
}

function renderChart() {
  const ctx = document.getElementById('footfallChart').getContext('2d');
  
  // Custom Dark Theme settings for Chart.js
  Chart.defaults.color = '#9ca3af';
  Chart.defaults.font.family = 'Inter';

  new Chart(ctx, {
    type: 'line',
    data: {
      labels: ['6 AM', '8 AM', '10 AM', '12 PM', '2 PM', '4 PM', '6 PM', '8 PM', '10 PM'],
      datasets: [
        {
          label: 'Today',
          data: [1200, 4500, 3200, 2100, 2400, 3800, 5200, 2800, 1100],
          borderColor: '#7c8cf8',
          backgroundColor: 'rgba(124, 140, 248, 0.1)',
          borderWidth: 3,
          tension: 0.4,
          fill: true,
          pointBackgroundColor: '#161b27',
          pointBorderColor: '#7c8cf8',
          pointBorderWidth: 2,
          pointRadius: 4
        },
        {
          label: 'Last Week',
          data: [1100, 4200, 3000, 2000, 2200, 3500, 4800, 2600, 1000],
          borderColor: '#4b5563',
          borderWidth: 2,
          borderDash: [5, 5],
          tension: 0.4,
          fill: false,
          pointRadius: 0
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: 'top', align: 'end', labels: { boxWidth: 12, usePointStyle: true } },
        tooltip: { backgroundColor: '#1e2538', titleColor: '#e8eaf0', bodyColor: '#9ca3af', padding: 12, borderColor: '#2d3a5e', borderWidth: 1 }
      },
      scales: {
        x: { grid: { color: '#1e2538', drawBorder: false } },
        y: { grid: { color: '#1e2538', drawBorder: false }, beginAtZero: true }
      }
    }
  });
}

// Boot up
initDashboard();
