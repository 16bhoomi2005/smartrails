const API = 'http://localhost:3000/api/v1';

// ── Auth Guard ─────────────────────────────────────────
// This page is strictly for SUPER_ADMIN
Auth.requireRole('SUPER_ADMIN');

// ── DOM refs ───────────────────────────────────────────
const cardsList    = document.getElementById('cardsList');
const pendingCount = document.getElementById('pendingCount');
const navEmail     = document.getElementById('navEmail');
const logoutBtn    = document.getElementById('logoutBtn');
const modalOverlay = document.getElementById('modalOverlay');
const modalEmail   = document.getElementById('modalEmail');
const modalTempPass= document.getElementById('modalTempPass');
const modalClose   = document.getElementById('modalClose');

navEmail.textContent = Auth.user.email;

// ── Logout ─────────────────────────────────────────────
logoutBtn.addEventListener('click', Auth.logout);

modalClose.addEventListener('click', () => {
  modalOverlay.classList.remove('visible');
});

// ── Helpers ────────────────────────────────────────────
function getInitials(name) {
  return name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

// ── Render a single request card ───────────────────────
function renderCard(req) {
  const card = document.createElement('div');
  card.className = 'request-card';
  card.id = `card-${req.id}`;

  card.innerHTML = `
    <div class="card-avatar">${getInitials(req.full_name)}</div>
    <div class="card-body">
      <div class="card-name">${req.full_name}</div>
      <div class="card-email">${req.email}</div>
      <div class="card-meta">
        <span class="badge badge-role"><i class="ti ti-shield"></i>${req.role_requested}</span>
        <span class="badge badge-station"><i class="ti ti-building-train"></i>${req.station_name || 'Unknown Station'}</span>
        <span class="badge badge-date"><i class="ti ti-calendar"></i>${formatDate(req.created_at)}</span>
      </div>
      <div class="card-reason">
        <strong>Reason</strong>
        ${req.reason}
      </div>
    </div>
    <div class="card-actions">
      <button class="btn-approve" id="approve-${req.id}">
        <i class="ti ti-check"></i> Approve
      </button>
      <button class="btn-reject" id="reject-${req.id}">
        <i class="ti ti-x"></i> Reject
      </button>
    </div>
  `;

  // Approve
  card.querySelector(`#approve-${req.id}`).addEventListener('click', () => handleApprove(req.id, req.email, card));
  // Reject
  card.querySelector(`#reject-${req.id}`).addEventListener('click', () => handleReject(req.id, card));

  return card;
}

// ── Remove card with animation ─────────────────────────
function removeCard(card) {
  card.classList.add('removing');
  setTimeout(() => {
    card.remove();
    updateCount(-1);
    if (document.querySelectorAll('.request-card').length === 0) {
      showEmpty();
    }
  }, 380);
}

let currentCount = 0;
function updateCount(delta) {
  currentCount += delta;
  pendingCount.textContent = currentCount;
}

function showEmpty() {
  cardsList.innerHTML = `
    <div class="state-box">
      <i class="ti ti-inbox"></i>
      <strong style="color:#6b7280">No Pending Requests</strong>
      <p>All access requests have been reviewed.</p>
    </div>
  `;
}

// ── Fetch all pending requests ──────────────────────────
async function loadRequests() {
  try {
    const res = await fetch(`${API}/admin/requests`, {
      headers: Auth.getHeaders()
    });

    const data = await res.json();

    // Remove skeletons
    document.getElementById('skel1')?.remove();
    document.getElementById('skel2')?.remove();

    if (!data.success) throw new Error(data.error?.message);

    const requests = data.data;
    currentCount = requests.length;
    pendingCount.textContent = currentCount;

    if (requests.length === 0) {
      showEmpty();
      return;
    }

    requests.forEach(req => {
      cardsList.appendChild(renderCard(req));
    });

  } catch (err) {
    document.getElementById('skel1')?.remove();
    document.getElementById('skel2')?.remove();
    cardsList.innerHTML = `
      <div class="state-box">
        <i class="ti ti-alert-circle" style="color:#f87171"></i>
        <strong style="color:#f87171">Failed to load requests</strong>
        <p>${err.message}</p>
      </div>
    `;
  }
}

// ── Approve handler ─────────────────────────────────────
async function handleApprove(id, email, card) {
  const approveBtn = card.querySelector(`#approve-${id}`);
  const rejectBtn  = card.querySelector(`#reject-${id}`);
  approveBtn.disabled = true;
  rejectBtn.disabled  = true;
  approveBtn.innerHTML = '<i class="ti ti-loader-2" style="animation:spin 0.7s linear infinite"></i> Approving...';

  try {
    const res = await fetch(`${API}/admin/requests/${id}/approve`, {
      method: 'PATCH',
      headers: Auth.getHeaders()
    });
    const data = await res.json();

    if (!data.success) throw new Error(data.error?.message);

    // Show modal with temp password
    modalEmail.textContent = data.data.email;
    modalTempPass.textContent = data.data.tempPassword;
    modalOverlay.classList.add('visible');

    removeCard(card);

  } catch (err) {
    approveBtn.disabled = false;
    rejectBtn.disabled  = false;
    approveBtn.innerHTML = '<i class="ti ti-check"></i> Approve';
    alert('Error: ' + err.message);
  }
}

// ── Reject handler ──────────────────────────────────────
async function handleReject(id, card) {
  if (!confirm('Are you sure you want to reject this request?')) return;

  const approveBtn = card.querySelector(`#approve-${id}`);
  const rejectBtn  = card.querySelector(`#reject-${id}`);
  approveBtn.disabled = true;
  rejectBtn.disabled  = true;
  rejectBtn.innerHTML = '<i class="ti ti-loader-2" style="animation:spin 0.7s linear infinite"></i> Rejecting...';

  try {
    const res = await fetch(`${API}/admin/requests/${id}/reject`, {
      method: 'PATCH',
      headers: Auth.getHeaders()
    });
    const data = await res.json();

    if (!data.success) throw new Error(data.error?.message);

    removeCard(card);

  } catch (err) {
    approveBtn.disabled = false;
    rejectBtn.disabled  = false;
    rejectBtn.innerHTML = '<i class="ti ti-x"></i> Reject';
    alert('Error: ' + err.message);
  }
}

// ── Spin keyframe for inline use ────────────────────────
const style = document.createElement('style');
style.textContent = '@keyframes spin { to { transform: rotate(360deg); } }';
document.head.appendChild(style);

// ── Init ────────────────────────────────────────────────
loadRequests();
