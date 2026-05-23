// ============================================
// STEP 1: Grab every element we need to control
// document.getElementById finds an element by its id attribute
// We store them in variables so we don't have to search every time
// ============================================

const form      = document.getElementById('loginForm');
const emailInput   = document.getElementById('email');
const passwordInput = document.getElementById('password');
const errorBox  = document.getElementById('errorBox');
const submitBtn = document.getElementById('submitBtn');


// ============================================
// STEP 2: Listen for the form submit event
//
// When the user clicks "Sign in", the browser fires
// a 'submit' event on the form element.
// We intercept it with addEventListener.
// ============================================

form.addEventListener('submit', async function(event) {

  // Prevent the browser's default behaviour.
  // By default, submitting a form refreshes the page.
  // We don't want that — we want to handle it ourselves.
  event.preventDefault();

  // ---- LOADING STATE ----
  // Disable the button so user can't click twice
  submitBtn.disabled = true;
  submitBtn.textContent = 'Signing in...';

  // Hide any previous error
  errorBox.style.display = 'none';

  // ---- READ THE INPUT VALUES ----
  // .value gets whatever the user typed
  // .trim() removes spaces at the start and end
  const email    = emailInput.value.trim();
  const password = passwordInput.value;

  // ---- BASIC VALIDATION ----
  // Check fields are not empty before sending to server
  if (email === '' || password === '') {
    showError('Please fill in all fields.');
    resetButton();
    return;  // Stop here — don't go to the server
  }

  // ---- SEND TO THE SERVER ----
  // fetch() makes an HTTP request to your backend API
  // We use try/catch to handle network errors gracefully
  try {
    const response = await fetch('http://localhost:3000/api/v1/auth/admin/login', {
      method: 'POST',                           // POST because we're sending data
      headers: {
        'Content-Type': 'application/json'      // Tell the server we're sending JSON
      },
      body: JSON.stringify({ email, password }) // Convert JS object to JSON string
    });

    // response.json() reads the response body as JSON
    const data = await response.json();

    if (data.success) {
      // ---- SUCCESS ----
      // Store the JWT token and user info so auth.js can use it
      localStorage.setItem('adminToken', data.data.token);
      localStorage.setItem('adminUser', JSON.stringify(data.data.user));

      submitBtn.textContent = '✓ Signed in!';
      
      // Redirect all roles to dashboard.html (Admin will have Settings sidebar unlocked!)
      window.location.href = 'dashboard.html';

    } else {
      // ---- SERVER RETURNED AN ERROR ----
      // e.g. wrong password — the server responded but said no
      showError(data.error.message);
      resetButton();
    }

  } catch (networkError) {
    // ---- NETWORK ERROR ----
    // e.g. server is not running, no internet
    showError('Cannot connect to server. Is it running?');
    resetButton();
  }

});


// ============================================
// HELPER FUNCTIONS
// Small reusable chunks of logic with clear names
// ============================================

// Show an error message in the red error box
function showError(message) {
  errorBox.textContent = '⚠ ' + message;
  errorBox.style.display = 'block';
}

// Put the button back to its original state
function resetButton() {
  submitBtn.disabled = false;
  submitBtn.textContent = 'Sign in →';
}