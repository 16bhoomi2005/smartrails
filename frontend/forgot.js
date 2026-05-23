const form      = document.getElementById('forgotForm');
const errorBox  = document.getElementById('errorBox');
const errorMsg  = document.getElementById('errorMsg');
const submitBtn = document.getElementById('submitBtn');
const spinner   = document.getElementById('spinner');
const btnText   = document.getElementById('btnText');
const btnIcon   = document.getElementById('btnIcon');
const successBox= document.getElementById('successBox');
const footerNote= document.getElementById('footerNote');

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  errorBox.style.display = 'none';
  submitBtn.disabled = true;
  spinner.style.display = 'block';
  btnText.textContent = 'Sending...';
  btnIcon.style.display = 'none';

  const email = document.getElementById('email').value.trim();

  try {
    const res = await fetch('http://localhost:3000/api/v1/auth/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email })
    });

    const data = await res.json();

    if (data.success) {
      form.style.display = 'none';
      footerNote.style.display = 'none';
      successBox.style.display = 'block';
    } else {
      throw new Error(data.error?.message || 'Failed to send reset link.');
    }
  } catch (err) {
    spinner.style.display = 'none';
    btnText.textContent = 'Send Reset Link';
    btnIcon.style.display = '';
    submitBtn.disabled = false;
    errorMsg.textContent = err.message;
    errorBox.style.display = 'flex';
  }
});
