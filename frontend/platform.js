const API = 'http://localhost:3000/api/v1';

// Read platform ID from URL: platform.html?id=...
const params = new URLSearchParams(window.location.search);
const platformId = params.get('id');

if (!platformId) {
  alert('No platform ID provided!');
  window.location.href = 'dashboard.html';
}

// Global state
let currentPlatform = null;

// Initialize
async function initPlatform() {
  try {
    const res = await fetch(`${API}/platforms/${platformId}`, {
      headers: Auth.getHeaders()
    });
    
    if (!res.ok) throw new Error('Failed to fetch platform');
    const { data } = await res.json();
    
    currentPlatform = data;
    
    // Update UI
    document.getElementById('pageTitle').textContent = `Platform ${data.platform_number} — ${data.station_name}`;
    updateUI(data.current_count, data.status);
    document.getElementById('gaugeCap').textContent = `/ ${data.max_capacity} cap`;
    
    renderCoaches();
    renderGates(data.gates);
    renderChart();
    
    // Setup WebSockets
    setupSocket();

  } catch (err) {
    console.error('Init error:', err);
  }
}

function updateUI(count, status) {
  const counterEl = document.getElementById('liveCounter');
  const badgeEl = document.getElementById('statusBadge');
  const fillEl = document.getElementById('gaugeFill');
  const pctEl = document.getElementById('gaugePct');
  
  const cap = currentPlatform.max_capacity;
  const pct = Math.min(100, Math.round((count / cap) * 100));
  
  // Flash animation
  counterEl.classList.remove('update-anim');
  void counterEl.offsetWidth; // Trigger reflow
  counterEl.classList.add('update-anim');
  
  counterEl.textContent = count;
  pctEl.textContent = `${pct}%`;
  
  // Radial stroke logic (circumference is ~440)
  const offset = 440 - (440 * pct) / 100;
  fillEl.style.strokeDashoffset = offset;
  
  // Status logic
  let badgeClass = 'status-normal';
  let strokeColor = '#10b981';
  
  if (status === 'CRITICAL') {
    badgeClass = 'status-critical';
    strokeColor = '#ef4444';
  } else if (status === 'MODERATE') {
    badgeClass = 'status-moderate';
    strokeColor = '#f59e0b';
  }
  
  badgeEl.className = `status-badge ${badgeClass}`;
  badgeEl.textContent = status;
  fillEl.style.stroke = strokeColor;
  
  // Randomly flutter coach densities to simulate movement
  const fills = document.querySelectorAll('.coach-fill');
  fills.forEach(f => {
    let newH = parseInt(f.style.height || '0') + (Math.random() * 20 - 10);
    if (newH < 5) newH = 5;
    if (newH > 100) newH = 100;
    
    f.style.height = `${newH}%`;
    f.className = 'coach-fill'; // reset
    if (newH > 80) f.classList.add('high');
    else if (newH > 50) f.classList.add('med');
    else f.classList.add('low');
  });
}

function renderCoaches() {
  const container = document.getElementById('coachGrid');
  
  // Authentic Mumbai Local 12-Car Rake Alignment
  const coaches = [
    { id: 'GEN', type: 'General', color: '#1e2538', border: '#2d3a5e' },
    { id: 'FC', type: 'First Class', color: 'linear-gradient(45deg, #ef4444 50%, #eab308 50%)', border: '#ef4444' }, // Red/Yellow
    { id: 'LFC', type: 'Ladies First', color: 'linear-gradient(45deg, #3b82f6 50%, #eab308 50%)', border: '#3b82f6' }, // Blue/Yellow
    { id: 'GEN', type: 'General', color: '#1e2538', border: '#2d3a5e' },
    { id: 'LSC', type: 'Ladies Second', color: 'linear-gradient(45deg, #10b981 50%, #e8eaf0 50%)', border: '#10b981' }, // Green/White
    { id: 'DIV', type: 'Divyangjan', color: '#8b5cf6', border: '#8b5cf6' }, // Divyangjan (middle)
    { id: 'GEN', type: 'General', color: '#1e2538', border: '#2d3a5e' },
    { id: 'GEN', type: 'General', color: '#1e2538', border: '#2d3a5e' },
    { id: 'FC', type: 'First Class', color: 'linear-gradient(45deg, #ef4444 50%, #eab308 50%)', border: '#ef4444' }, // Red/Yellow
    { id: 'LSC', type: 'Ladies Second', color: 'linear-gradient(45deg, #10b981 50%, #e8eaf0 50%)', border: '#10b981' }, // Green/White
    { id: 'GEN', type: 'General', color: '#1e2538', border: '#2d3a5e' },
    { id: 'GEN', type: 'General', color: '#1e2538', border: '#2d3a5e' }
  ];
  
  container.innerHTML = coaches.map((c, idx) => {
    // Generate random baseline density
    const density = Math.floor(Math.random() * 80) + 10;
    let fillClass = 'low';
    if (density > 80) fillClass = 'high';
    else if (density > 50) fillClass = 'med';
    
    return `
      <div class="coach-box" style="border-color: ${c.border};">
        <div class="coach-fill ${fillClass}" style="height: ${density}%;"></div>
        <div style="position:absolute; top:0; left:0; width:100%; height:4px; background: ${c.color}; z-index:3;"></div>
        <div class="coach-id">${c.id}</div>
        <div class="coach-type" style="text-align:center; font-size:9px;">${c.type}</div>
      </div>
    `;
  }).join('');
}

function renderGates(gates) {
  const tbody = document.getElementById('gatesTableBody');
  if (!gates || gates.length === 0) {
    tbody.innerHTML = '<tr><td colspan="3" style="text-align:center;">No gates found.</td></tr>';
    return;
  }
  
  tbody.innerHTML = gates.map(g => {
    const isOpen = g.status === 'OPEN';
    return `
      <tr>
        <td><strong>${g.gate_number}</strong></td>
        <td>
          <div class="${isOpen ? 'gate-open' : 'gate-closed'}">
            <i class="ti ${isOpen ? 'ti-circle-check' : 'ti-circle-x'}"></i> ${g.status}
          </div>
        </td>
        <td>
          <button style="background:transparent; border:1px solid #2d3a5e; color:#9ca3af; padding:4px 10px; border-radius:4px; cursor:pointer; font-size:12px;">
            ${isOpen ? 'Close' : 'Open'}
          </button>
        </td>
      </tr>
    `;
  }).join('');
}

// ── WebSockets ─────────────────────────────────────────
function setupSocket() {
  const socket = io('http://localhost:3000', {
    withCredentials: true
  });
  
  socket.on('connect', () => {
    console.log('Connected to WebSocket server');
    socket.emit('join_platform', platformId);
  });
  
  socket.on('scan_update', (payload) => {
    console.log('Real-time scan received:', payload);
    // Live update the UI!
    updateUI(payload.current_count, payload.status);
  });
}

// ── Simulation Button ──────────────────────────────────
document.getElementById('simulateBtn').addEventListener('click', async () => {
  // Simulate 5 passengers entering at once
  try {
    await fetch(`${API}/scans/simulate`, {
      method: 'POST',
      headers: Auth.getHeaders(),
      body: JSON.stringify({ platform_id: platformId, count: 5 })
    });
  } catch (err) {
    console.error('Simulate error:', err);
  }
});

// ── QR Ticket Scanner Simulation ──────────────────────
document.getElementById('validateQrBtn').addEventListener('click', async () => {
  const tokenInput = document.getElementById('qrTokenInput');
  const resultMsg = document.getElementById('scanResultMsg');
  const token = tokenInput.value.trim();

  if (!token) {
    resultMsg.style.color = '#ef4444';
    resultMsg.textContent = '⚠️ Please enter or paste a ticket QR token UUID!';
    return;
  }

  try {
    resultMsg.style.color = '#9ca3af';
    resultMsg.textContent = '🔍 Validating ticket QR with PostgreSQL...';

    const res = await fetch(`${API}/scans/validate-ticket`, {
      method: 'POST',
      headers: {
        ...Auth.getHeaders(),
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ qr_token: token })
    });

    const data = await res.json();

    if (res.ok) {
      resultMsg.style.color = '#10b981';
      resultMsg.textContent = `✅ Access Granted! ${data.message || 'Ticket verified.'}`;
      tokenInput.value = ''; // clear input on success
      
      // Auto-clear message after 5 seconds
      setTimeout(() => {
        if (resultMsg.textContent.includes('Access Granted')) {
          resultMsg.textContent = '';
        }
      }, 5000);
    } else {
      resultMsg.style.color = '#ef4444';
      resultMsg.textContent = `❌ Access Denied: ${data.error || 'Invalid or used ticket.'}`;
    }
  } catch (err) {
    console.error('QR validation error:', err);
    resultMsg.style.color = '#ef4444';
    resultMsg.textContent = '❌ Connection failure: Could not reach backend validator.';
  }
});

// ── Camera QR Code Scanner ─────────────────────────────
let html5QrCode = null;

function stopScanner() {
  if (html5QrCode && html5QrCode.isScanning) {
    html5QrCode.stop().then(() => {
      document.getElementById('cameraScannerContainer').style.display = 'none';
      document.getElementById('stopCameraBtn').style.display = 'none';
      document.getElementById('startCameraBtn').style.display = 'flex';
    }).catch(err => {
      console.error('Error stopping camera:', err);
    });
  } else {
    document.getElementById('cameraScannerContainer').style.display = 'none';
    document.getElementById('stopCameraBtn').style.display = 'none';
    document.getElementById('startCameraBtn').style.display = 'flex';
  }
}

function startScanner() {
  document.getElementById('cameraScannerContainer').style.display = 'block';
  document.getElementById('startCameraBtn').style.display = 'none';
  document.getElementById('stopCameraBtn').style.display = 'flex';

  if (!html5QrCode) {
    html5QrCode = new Html5Qrcode("reader");
  }

  const qrCodeSuccessCallback = (decodedText, decodedResult) => {
    console.log(`QR Decoded text:`, decodedText);
    
    let token = decodedText;
    try {
      const parsed = JSON.parse(decodedText);
      if (parsed && parsed.ticketId) {
        token = parsed.ticketId;
      }
    } catch (e) {
      // If it fails to parse as JSON, treat as raw ticket UUID string
    }

    document.getElementById('qrTokenInput').value = token;
    
    // Stop the scanner cleanly
    stopScanner();

    // Trigger ticket verification automatically
    document.getElementById('validateQrBtn').click();
  };

  const config = { fps: 10, qrbox: { width: 250, height: 250 } };

  // Attempt using environment (back) camera first
  html5QrCode.start(
    { facingMode: "environment" },
    config,
    qrCodeSuccessCallback
  ).catch(err => {
    console.warn("Could not start environment camera. Trying user (front) camera...", err);
    html5QrCode.start(
      { facingMode: "user" },
      config,
      qrCodeSuccessCallback
    ).catch(err2 => {
      console.error("Camera startup failed completely:", err2);
      const resultMsg = document.getElementById('scanResultMsg');
      resultMsg.style.color = '#ef4444';
      resultMsg.textContent = '❌ Camera Access Failed: Please enable camera permissions.';
      stopScanner();
    });
  });
}

document.getElementById('startCameraBtn').addEventListener('click', startScanner);
document.getElementById('stopCameraBtn').addEventListener('click', stopScanner);

// ── Dummy Chart ────────────────────────────────────────
function renderChart() {
  const ctx = document.getElementById('velocityChart').getContext('2d');
  Chart.defaults.color = '#9ca3af';
  Chart.defaults.font.family = 'Inter';

  new Chart(ctx, {
    type: 'bar',
    data: {
      labels: ['1h ago', '45m ago', '30m ago', '15m ago', 'Now'],
      datasets: [{
        label: 'Scans',
        data: [150, 180, 220, 310, 450],
        backgroundColor: '#7c8cf8',
        borderRadius: 4
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { grid: { display: false } },
        y: { grid: { color: '#1e2538' }, beginAtZero: true }
      }
    }
  });
}

// Boot up
initPlatform();
