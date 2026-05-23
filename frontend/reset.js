// Read token from URL: reset-password.html?token=abc123
const params = new URLSearchParams(window.location.search);
const token  = params.get('token');

const form          = document.getElementById('resetForm');
const errorBox      = document.getElementById('errorBox');
const errorMsg      = document.getElementById('errorMsg');
const submitBtn     = document.getElementById('submitBtn');
const spinner       = document.getElementById('spinner');
const btnText       = document.getElementById('btnText');
const btnIcon       = document.getElementById('btnIcon');
const successBox    = document.getElementById('successBox');
const invalidBox    = document.getElementById('invalidBox');
const footerNote    = document.getElementById('footerNote');
const passwordInput = document.getElementById('password');
const confirmInput  = document.getElementById('confirmPassword');
const strengthFill  = document.getElementById('strengthFill');
const strengthLabel = document.getElementById('strengthLabel');

// If no token in URL, show invalid state immediately
if (!token) {
  form.style.display = 'none';
  footerNote.style.display = 'none';
  invalidBox.style.display = 'block';
}

// ── Eye toggle buttons ──────────────────────────────────
document.getElementById('eyeBtn1').addEventListener('click', () => {
  const show = passwordInput.type === 'password';
  passwordInput.type = show ? 'text' : 'password';
  document.getElementById('eyeIcon1').className = show ? 'ti ti-eye-off' : 'ti ti-eye';
});
document.getElementById('eyeBtn2').addEventListener('click', () => {
  const show = confirmInput.type === 'password';
  confirmInput.type = show ? 'text' : 'password';
  document.getElementById('eyeIcon2').className = show ? 'ti ti-eye-off' : 'ti ti-eye';
});

// ── Password strength meter ─────────────────────────────
const strengthColors = ['#ef4444', '#f97316', '#eab308', '#22c55e'];
const strengthTexts  = ['Too weak', 'Weak', 'Good', 'Strong'];

passwordInput.addEventListener('input', () => {
  const val = passwordInput.value;
  let score = 0;
  if (val.length >= 8)  score++;
  if (/[A-Z]/.test(val)) score++;
  if (/[0-9]/.test(val)) score++;
  if (/[^A-Za-z0-9]/.test(val)) score++;

  if (val.length === 0) {
    strengthFill.style.width = '0';
    strengthLabel.textContent = '';
  } else {
    const idx = Math.max(0, score - 1);
    strengthFill.style.width  = `${(score / 4) * 100}%`;
    strengthFill.style.background = strengthColors[idx];
    strengthLabel.textContent = strengthTexts[idx];
    strengthLabel.style.color = strengthColors[idx];
  }
});

// ── Form submit ────────────────────────────────────────
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  errorBox.style.display = 'none';

  const password = passwordInput.value;
  const confirm  = confirmInput.value;

  if (password.length < 8) {
    errorMsg.textContent = 'Password must be at least 8 characters.';
    errorBox.style.display = 'flex';
    return;
  }
  if (password !== confirm) {
    errorMsg.textContent = 'Passwords do not match.';
    errorBox.style.display = 'flex';
    return;
  }

  submitBtn.disabled = true;
  spinner.style.display = 'block';
  btnText.textContent = 'Resetting...';
  btnIcon.style.display = 'none';

  try {
    const res = await fetch('http://localhost:3000/api/v1/auth/reset-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, password })
    });

    const data = await res.json();

    if (data.success) {
      form.style.display = 'none';
      footerNote.style.display = 'none';
      successBox.style.display = 'block';
    } else {
      // Token invalid/expired/used — show the invalid screen
      const invalidCodes = ['INVALID_TOKEN', 'TOKEN_USED', 'TOKEN_EXPIRED'];
      if (invalidCodes.includes(data.error?.code)) {
        form.style.display = 'none';
        footerNote.style.display = 'none';
        invalidBox.style.display = 'block';
      } else {
        throw new Error(data.error?.message || 'Reset failed.');
      }
    }
  } catch (err) {
    spinner.style.display = 'none';
    btnText.textContent = 'Set New Password';
    btnIcon.style.display = '';
    submitBtn.disabled = false;
    errorMsg.textContent = err.message;
    errorBox.style.display = 'flex';
  }
});
