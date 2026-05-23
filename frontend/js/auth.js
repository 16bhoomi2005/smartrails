/**
 * Smart Rails - Shared Frontend Auth Guard
 * Include this script at the TOP of every protected page's <head>
 * It runs immediately and redirects before the page even renders if invalid.
 */

(function () {
  const token = localStorage.getItem('adminToken');
  const user = JSON.parse(localStorage.getItem('adminUser') || 'null');

  // 1. Check if they exist at all
  if (!token || !user) {
    console.warn('Auth Guard: No token found. Redirecting to login.');
    return redirectToLogin();
  }

  // 2. Check if the token is expired by decoding the JWT payload
  try {
    // A JWT has 3 parts separated by dots. The payload is the middle part.
    const payloadBase64 = token.split('.')[1];
    // Decode base64 to string, then parse to JSON
    const payloadJson = atob(payloadBase64.replace(/-/g, '+').replace(/_/g, '/'));
    const payload = JSON.parse(payloadJson);

    // exp is in seconds, Date.now() is in milliseconds
    const currentTime = Math.floor(Date.now() / 1000);

    if (payload.exp < currentTime) {
      console.warn('Auth Guard: Token expired. Redirecting to login.');
      return redirectToLogin();
    }
  } catch (err) {
    console.error('Auth Guard: Invalid token format. Redirecting.');
    return redirectToLogin();
  }

  // 3. Expose a global Auth object for the rest of the app to use
  window.Auth = {
    token: token,
    user: user,
    
    // Helper to get headers for fetch API calls
    getHeaders: () => ({
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }),

    // Helper to enforce roles on a page
    requireRole: (...allowedRoles) => {
      if (!allowedRoles.includes(user.role)) {
        alert(`Access Denied. You do not have permission to view this page.`);
        // Send them back to login
        const pathDepth = window.location.pathname.split('/').length - 2;
        const prefix = pathDepth > 0 ? '../'.repeat(pathDepth) : './';
        window.location.href = prefix + 'login.html'; 
      }
    },

    // Helper to logout
    logout: () => {
      localStorage.removeItem('adminToken');
      localStorage.removeItem('adminUser');
      window.location.href = '/login.html';
    }
  };

  function redirectToLogin() {
    // Clear any bad data
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminUser');
    
    // Redirect relative to root
    // If we are in /admin/requests.html, we need to go up a level to /login.html
    const pathDepth = window.location.pathname.split('/').length - 2;
    const prefix = pathDepth > 0 ? '../'.repeat(pathDepth) : './';
    
    window.location.replace(prefix + 'login.html');
  }

})();
