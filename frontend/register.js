document.addEventListener('DOMContentLoaded', async () => {
  const form = document.getElementById('registerForm');
  const errorBox = document.getElementById('errorBox');
  const errorMsg = document.getElementById('errorMsg');
  const submitBtn = document.getElementById('submitBtn');
  const spinner = document.getElementById('spinner');
  const btnText = document.getElementById('btnText');
  const btnArrow = document.getElementById('btnArrow');
  const successMessage = document.getElementById('successMessage');
  const footerNote = document.getElementById('footerNote');
  const stationSelect = document.getElementById('stationId');

  // Fetch stations
  try {
    const res = await fetch('http://localhost:3000/api/v1/stations');
    const data = await res.json();
    if (data.success) {
      stationSelect.innerHTML = '<option value="" disabled selected>Select your station...</option>';
      data.data.forEach(station => {
        const option = document.createElement('option');
        option.value = station.id;
        option.textContent = station.name;
        stationSelect.appendChild(option);
      });
    } else {
      stationSelect.innerHTML = '<option value="" disabled selected>Failed to load stations</option>';
    }
  } catch (err) {
    console.error('Failed to fetch stations:', err);
    stationSelect.innerHTML = '<option value="" disabled selected>Failed to load stations</option>';
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorBox.style.display = 'none';
    submitBtn.disabled = true;
    spinner.style.display = 'block';
    btnText.textContent = 'Submitting...';
    btnArrow.style.display = 'none';

    const payload = {
      full_name: document.getElementById('fullName').value.trim(),
      email: document.getElementById('email').value.trim(),
      station_id: document.getElementById('stationId').value,
      role_requested: document.getElementById('roleRequested').value,
      reason: document.getElementById('reason').value.trim()
    };

    try {
      const response = await fetch('http://localhost:3000/api/v1/access-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const result = await response.json();

      if (result.success) {
        // Show success screen
        form.style.display = 'none';
        footerNote.style.display = 'none';
        successMessage.style.display = 'block';
      } else {
        throw new Error(result.error.message || 'Failed to submit request.');
      }
    } catch (err) {
      spinner.style.display = 'none';
      btnText.textContent = 'Submit Request';
      btnArrow.style.display = '';
      submitBtn.disabled = false;
      errorMsg.textContent = err.message;
      errorBox.style.display = 'flex';
    }
  });
});
