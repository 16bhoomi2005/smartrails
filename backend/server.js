// Load environment variables from .env file FIRST
// Must be the very first line before anything else
require('dotenv').config();

const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { Pool } = require('pg');
const cors = require('cors');
const http = require('http');

// ============================================================
// 1. CREATE THE EXPRESS APP & HTTP SERVER
// ============================================================
const app = express();
const server = http.createServer(app);

// Initialize Socket.io
const socketService = require('./services/socket.service');
socketService.init(server);

// ============================================================
// 2. MIDDLEWARE — functions that run on EVERY request
//    before your route handlers
// ============================================================

// Parse incoming JSON bodies automatically
// Without this, req.body would be undefined
app.use(express.json());

app.use(cors({
  origin: ['http://localhost:5500', 'http://127.0.0.1:5500', 'http://localhost:3001', 'http://localhost:8081', 'http://127.0.0.1:8081'],
  credentials: true
}));

// ============================================================
// 3. DATABASE CONNECTION
// Pool = a group of reusable database connections
// More efficient than opening a new connection every request
// ============================================================
const db = new Pool({
  connectionString: process.env.DATABASE_URL
});

// Test the database connection when the server starts
db.connect()
  .then(() => console.log('✓ Connected to PostgreSQL'))
  .catch(err => console.error('✗ Database connection failed:', err.message));

// ============================================================
// 4. HEALTH CHECK ENDPOINT
// GET /health — returns 200 OK
// Used to check if the server is running
// ============================================================
app.get('/health', (req, res) => {
  res.json({ success: true, message: 'Smart Rails API is running' });
});

// ============================================================
// 5. LOGIN ENDPOINT
// POST /api/v1/auth/admin/login
// This is the endpoint your login.js calls
// ============================================================

// Import and use register, stations, admin, auth, platform, scan, and alert routes
const registerRoutes = require('./routes/register.routes.js')(db);
const stationsRoutes = require('./routes/stations.routes.js')(db);
const adminRoutes    = require('./routes/admin.routes.js')(db);
const authRoutes     = require('./routes/auth.routes.js')(db);
const platformRoutes = require('./routes/platform.routes.js')(db);
const scanRoutes     = require('./routes/scan.routes.js')(db);
const alertRoutes    = require('./routes/alert.routes.js')(db);
const analyticsRoutes = require('./routes/analytics.routes.js')(db);
const userRoutes     = require('./routes/user.routes.js')(db);
const passengerRoutes  = require('./routes/passenger.routes.js')(db);
const historyRoutes   = require('./routes/history.routes.js')(db);

app.use('/api/v1/access-requests', registerRoutes);
app.use('/api/v1/stations', stationsRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/platforms', platformRoutes);
app.use('/api/v1/scans', scanRoutes);
app.use('/api/v1/alerts', alertRoutes);
app.use('/api/v1/analytics', analyticsRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/passenger', passengerRoutes);
app.use('/api/v1/history', historyRoutes);

app.post('/api/v1/auth/admin/login', async (req, res) => {

  // ----------------------------------------------------------
  // STEP A: Extract email and password from the request body
  // req.body contains the JSON your form sent
  // ----------------------------------------------------------
  const { email, password } = req.body || {};

  // ----------------------------------------------------------
  // STEP B: Validate — check both fields were provided
  // Return 400 Bad Request if anything is missing
  // ----------------------------------------------------------
  if (!email || !password) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'MISSING_FIELDS',
        message: 'Email and password are required'
      }
    });
  }

  // ----------------------------------------------------------
  // STEP C: Look up the user in the database
  // $1 is a parameterized query — prevents SQL injection attacks
  // NEVER do: `WHERE email = '${email}'` — that's dangerous
  // ----------------------------------------------------------
  try {
    const result = await db.query(
      'SELECT id, email, password_hash, role FROM admin_users WHERE email = $1',
      [email]  // $1 gets replaced with this value, safely
    );

    // If no rows returned, the email doesn't exist
    // We say "invalid credentials" not "email not found"
    // — never tell attackers which part is wrong
    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'INVALID_CREDENTIALS',
          message: 'Invalid email or password'
        }
      });
    }

    const user = result.rows[0]; // The matching admin user row

    // ----------------------------------------------------------
    // STEP D: Compare the typed password against the stored hash
    // bcrypt.compare returns true if they match, false if not
    // This takes ~100ms intentionally — it's slow to prevent brute force
    // ----------------------------------------------------------
    const passwordValid = await bcrypt.compare(password, user.password_hash);

    if (!passwordValid) {
      // Wrong password — same error message as wrong email
      return res.status(401).json({
        success: false,
        error: {
          code: 'INVALID_CREDENTIALS',
          message: 'Invalid email or password'
        }
      });
    }

    // ----------------------------------------------------------
    // STEP E: Password is correct — create a JWT token
    //
    // jwt.sign(payload, secret, options)
    // payload = data stored inside the token (visible to anyone who decodes it)
    // secret  = the key used to sign it (only your server knows this)
    // options = expiry time etc.
    // ----------------------------------------------------------
    const token = jwt.sign(
      {
        sub: user.id,       // subject — who this token belongs to
        email: user.email,
        role: user.role,    // STATION_MASTER, SUPER_ADMIN etc.
      },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }  // token expires after 8 hours (one shift)
    );

    // ----------------------------------------------------------
    // STEP F: Send the success response back to the frontend
    // The frontend stores this token and sends it with future requests
    // ----------------------------------------------------------
    console.log(`✓ Login successful: ${user.email} (${user.role})`);

    return res.status(200).json({
      success: true,
      data: {
        token,
        user: {
          id: user.id,
          email: user.email,
          role: user.role
        }
      }
    });

  } catch (dbError) {
    // Something went wrong with the database — not the user's fault
    console.error('Database error during login:', dbError.message);

    return res.status(500).json({
      success: false,
      error: {
        code: 'SERVER_ERROR',
        message: 'Something went wrong. Please try again.'
      }
    });
  }
});

// ============================================================
// 6. START THE SERVER
// Listen on the port from .env, default to 3000
// ============================================================
const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
  console.log(`✓ Smart Rails API running at http://localhost:${PORT}`);
  console.log(`  Health check: http://localhost:${PORT}/health`);
  console.log(`  Login:        POST http://localhost:${PORT}/api/v1/auth/admin/login`);
});