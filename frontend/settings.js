const API = 'http://localhost:3000/api/v1';

// Restrict page access locally
Auth.requireRole('SUPER_ADMIN');

// Tab Switching Logic
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    
    btn.classList.add('active');
    const tabId = btn.getAttribute('data-tab');
    document.getElementById(`tab-${tabId}`).classList.add('active');

    // Trigger tab-specific fetches
    if (tabId === 'users') fetchStaff();
    if (tabId === 'requests') fetchRequests();
    if (tabId === 'infra') fetchStationsForSelect();
  });
});

// ── Tab 1: Staff Management ─────────────────────────────
async function fetchStaff() {
  try {
    const res = await fetch(`${API}/users`, { headers: Auth.getHeaders() });
    if (!res.ok) throw new Error();
    const { data } = await res.json();
    
    const tbody = document.getElementById('usersTableBody');
    if (data.length === 0) {
      tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; color:#6b7280;">No staff registered.</td></tr>`;
      return;
    }

    const isSuper = Auth.user.role === 'SUPER_ADMIN';

    tbody.innerHTML = data.map(u => {
      const activeText = u.is_active ? 'Active' : 'Deactivated';
      const btnText = u.is_active ? 'Deactivate' : 'Activate';
      const btnClass = u.is_active ? 'deactivate' : 'activate';
      
      const isSelf = u.email === Auth.user.email;
      const disabledAttr = (isSuper && !isSelf) ? '' : 'disabled';

      return `
        <tr>
          <td style="font-weight:600;">${u.email}</td>
          <td>${u.station_name || 'All Stations'}</td>
          <td>
            <select class="select-role" ${disabledAttr} onchange="changeStaffRole('${u.id}', this.value)">
              <option value="STAFF" ${u.role === 'STAFF' ? 'selected' : ''}>Staff</option>
              <option value="STATION_MASTER" ${u.role === 'STATION_MASTER' ? 'selected' : ''}>Station Master</option>
              <option value="SUPER_ADMIN" ${u.role === 'SUPER_ADMIN' ? 'selected' : ''}>Super Admin</option>
            </select>
          </td>
          <td>
            <span style="color: ${u.is_active ? '#10b981' : '#ef4444'}; font-weight:600;">${activeText}</span>
          </td>
          <td>
            <button class="btn-status ${btnClass}" ${disabledAttr} onclick="toggleStaffStatus('${u.id}', ${!u.is_active})">
              ${btnText}
            </button>
          </td>
        </tr>
      `;
    }).join('');

  } catch (err) {
    console.error('Error fetching staff:', err);
  }
}

async function changeStaffRole(userId, newRole) {
  try {
    const res = await fetch(`${API}/users/${userId}/role`, {
      method: 'PUT',
      headers: Auth.getHeaders(),
      body: JSON.stringify({ role: newRole })
    });
    if (res.ok) alert('Staff role updated successfully!');
  } catch (err) {
    console.error(err);
  }
}

async function toggleStaffStatus(userId, targetStatus) {
  try {
    const res = await fetch(`${API}/users/${userId}/status`, {
      method: 'PUT',
      headers: Auth.getHeaders(),
      body: JSON.stringify({ is_active: targetStatus })
    });
    if (res.ok) {
      alert(`Staff member ${targetStatus ? 'activated' : 'deactivated'} successfully!`);
      fetchStaff();
    }
  } catch (err) {
    console.error(err);
  }
}

// ── Tab 2: Access Requests ──────────────────────────────
async function fetchRequests() {
  try {
    const res = await fetch(`${API}/admin/requests`, { headers: Auth.getHeaders() });
    if (!res.ok) throw new Error();
    const { data } = await res.json();
    
    const tbody = document.getElementById('requestsTableBody');
    if (!data || data.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:#6b7280; padding:20px 0;">No pending access requests.</td></tr>`;
      return;
    }

    tbody.innerHTML = data.map(r => `
      <tr>
        <td style="font-weight:600;">${r.full_name}</td>
        <td>${r.email}</td>
        <td><span style="color:#a5b4fc; font-weight:600;">${r.role_requested}</span></td>
        <td>${r.station_name || 'N/A'}</td>
        <td style="font-size:12px; color:#9ca3af; max-width:200px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${r.reason}">${r.reason}</td>
        <td>
          <div style="display:flex; gap:8px;">
            <button class="btn-status activate" onclick="approveRequest('${r.id}')">Approve</button>
            <button class="btn-status deactivate" onclick="rejectRequest('${r.id}')">Reject</button>
          </div>
        </td>
      </tr>
    `).join('');
  } catch (err) {
    console.error(err);
  }
}

async function approveRequest(requestId) {
  try {
    const res = await fetch(`${API}/admin/requests/${requestId}/approve`, {
      method: 'PATCH',
      headers: Auth.getHeaders()
    });
    if (!res.ok) throw new Error();
    const { data } = await res.json();

    // Show success modal with temporary password
    document.getElementById('approvedEmail').textContent = data.email;
    document.getElementById('tempPassword').textContent = data.tempPassword;
    document.getElementById('approvalModalOverlay').classList.add('visible');

    fetchRequests();
  } catch (err) {
    console.error(err);
  }
}

async function rejectRequest(requestId) {
  if (!confirm('Are you sure you want to reject this request?')) return;
  try {
    const res = await fetch(`${API}/admin/requests/${requestId}/reject`, {
      method: 'PATCH',
      headers: Auth.getHeaders()
    });
    if (res.ok) {
      alert('Request rejected successfully.');
      fetchRequests();
    }
  } catch (err) {
    console.error(err);
  }
}

document.getElementById('modalClose').addEventListener('click', () => {
  document.getElementById('approvalModalOverlay').classList.remove('visible');
});

// ── Tab 3: Infrastructure (Stations & Platforms) ────────
async function fetchStationsForSelect() {
  try {
    const res = await fetch(`${API}/stations`);
    if (!res.ok) return;
    const { data } = await res.json();

    const select = document.getElementById('platformStationSelect');
    select.innerHTML = data.map(s => `<option value="${s.id}">${s.name} (${s.code})</option>`).join('');
  } catch (err) {
    console.error(err);
  }
}

document.getElementById('stationForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = document.getElementById('stationName').value;
  const code = document.getElementById('stationCode').value;

  try {
    const res = await fetch(`${API}/users/stations`, {
      method: 'POST',
      headers: Auth.getHeaders(),
      body: JSON.stringify({ name, code })
    });

    if (res.ok) {
      alert('Station added successfully!');
      document.getElementById('stationForm').reset();
      fetchStationsForSelect();
    }
  } catch (err) {
    console.error(err);
  }
});

document.getElementById('platformForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const station_id = document.getElementById('platformStationSelect').value;
  const platform_number = parseInt(document.getElementById('platformNumber').value);
  const max_capacity = parseInt(document.getElementById('platformCapacity').value);

  try {
    const res = await fetch(`${API}/users/platforms`, {
      method: 'POST',
      headers: Auth.getHeaders(),
      body: JSON.stringify({ station_id, platform_number, max_capacity })
    });

    if (res.ok) {
      alert('Platform added successfully!');
      document.getElementById('platformForm').reset();
    }
  } catch (err) {
    console.error(err);
  }
});

// ── Tab 4: Global Config ────────────────────────────────
document.getElementById('configForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const warning = parseInt(document.getElementById('warningThreshold').value);
  const critical = parseInt(document.getElementById('criticalThreshold').value);

  try {
    const res = await fetch(`${API}/users/config/thresholds`, {
      method: 'POST',
      headers: Auth.getHeaders(),
      body: JSON.stringify({ warning_threshold: warning, critical_threshold: critical })
    });

    if (res.ok) {
      alert('Capacity warning thresholds saved and audited!');
    }
  } catch (err) {
    console.error(err);
  }
});

// Boot up
fetchStaff();
