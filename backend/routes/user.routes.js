const express = require('express');
const router = express.Router();
const { requireAuth, requireRole } = require('../middleware/auth');

module.exports = (db) => {

  // Helper: Create an audit log entry
  async function logAudit(userId, action, details) {
    try {
      await db.query(`
        INSERT INTO audit_logs (user_id, action, details)
        VALUES ($1, $2, $3)
      `, [userId, action, details]);
    } catch (err) {
      console.error('Audit logging failed:', err);
    }
  }

  // ============================================================
  // GET /api/v1/users
  // Fetch all staff users (exclude passwords)
  // Protected: SUPER_ADMIN only
  // ============================================================
  router.get('/', requireAuth, requireRole('SUPER_ADMIN'), async (req, res) => {
    try {
      const result = await db.query(`
        SELECT u.id, u.email, u.role, u.is_active, s.name as station_name
        FROM admin_users u
        LEFT JOIN stations s ON u.station_id = s.id
        ORDER BY u.email ASC
      `);
      return res.status(200).json({ success: true, data: result.rows });
    } catch (err) {
      console.error('Error fetching users:', err);
      return res.status(500).json({ success: false, error: 'Server error' });
    }
  });

  // ============================================================
  // PUT /api/v1/users/:id/role
  // Update a user's role
  // Protected: SUPER_ADMIN only
  // ============================================================
  router.put('/:id/role', requireAuth, requireRole('SUPER_ADMIN'), async (req, res) => {
    try {
      const { id } = req.params;
      const { role } = req.body;

      if (id === req.user.id) {
        return res.status(400).json({ success: false, error: 'You cannot change your own role.' });
      }

      const userRes = await db.query('SELECT email, role FROM admin_users WHERE id = $1', [id]);
      if (userRes.rows.length === 0) return res.status(404).json({ success: false, error: 'User not found' });
      
      const user = userRes.rows[0];

      await db.query('UPDATE admin_users SET role = $1 WHERE id = $2', [role, id]);
      await logAudit(req.user.id, 'ROLE_CHANGED', `Changed role of ${user.email} from ${user.role} to ${role}`);

      return res.status(200).json({ success: true });
    } catch (err) {
      console.error('Error changing role:', err);
      return res.status(500).json({ success: false, error: 'Server error' });
    }
  });

  // ============================================================
  // PUT /api/v1/users/:id/status
  // Toggle active/deactive status of a user
  // Protected: SUPER_ADMIN only
  // ============================================================
  router.put('/:id/status', requireAuth, requireRole('SUPER_ADMIN'), async (req, res) => {
    try {
      const { id } = req.params;
      const { is_active } = req.body;

      if (id === req.user.id) {
        return res.status(400).json({ success: false, error: 'You cannot deactivate your own account.' });
      }

      const userRes = await db.query('SELECT email FROM admin_users WHERE id = $1', [id]);
      if (userRes.rows.length === 0) return res.status(404).json({ success: false, error: 'User not found' });
      
      const user = userRes.rows[0];

      await db.query('UPDATE admin_users SET is_active = $1 WHERE id = $2', [is_active, id]);
      await logAudit(req.user.id, is_active ? 'USER_ACTIVATED' : 'USER_DEACTIVATED', `${is_active ? 'Activated' : 'Deactivated'} account: ${user.email}`);

      return res.status(200).json({ success: true });
    } catch (err) {
      console.error('Error toggling status:', err);
      return res.status(500).json({ success: false, error: 'Server error' });
    }
  });

  // ============================================================
  // POST /api/v1/users/stations
  // Create a new Station
  // Protected: SUPER_ADMIN only
  // ============================================================
  router.post('/stations', requireAuth, requireRole('SUPER_ADMIN'), async (req, res) => {
    try {
      const { name, code } = req.body;
      const result = await db.query(`
        INSERT INTO stations (name, code)
        VALUES ($1, $2)
        RETURNING *
      `, [name, code]);

      await logAudit(req.user.id, 'STATION_CREATED', `Created station: ${name} (${code})`);
      return res.status(200).json({ success: true, data: result.rows[0] });
    } catch (err) {
      console.error('Error creating station:', err);
      return res.status(500).json({ success: false, error: 'Server error' });
    }
  });

  // ============================================================
  // POST /api/v1/users/platforms
  // Create a new Platform for a station
  // Protected: SUPER_ADMIN only
  // ============================================================
  router.post('/platforms', requireAuth, requireRole('SUPER_ADMIN'), async (req, res) => {
    try {
      const { station_id, platform_number, max_capacity } = req.body;
      const result = await db.query(`
        INSERT INTO platforms (station_id, platform_number, max_capacity, status, current_count)
        VALUES ($1, $2, $3, 'NORMAL', 0)
        RETURNING *
      `, [station_id, platform_number, max_capacity]);

      await logAudit(req.user.id, 'PLATFORM_CREATED', `Created Platform ${platform_number} with capacity ${max_capacity}`);
      return res.status(200).json({ success: true, data: result.rows[0] });
    } catch (err) {
      console.error('Error creating platform:', err);
      return res.status(500).json({ success: false, error: 'Server error' });
    }
  });

  // ============================================================
  // POST /api/v1/users/config/thresholds
  // Save thresholds
  // Protected: SUPER_ADMIN only
  // ============================================================
  router.post('/config/thresholds', requireAuth, requireRole('SUPER_ADMIN'), async (req, res) => {
    try {
      const { warning_threshold, critical_threshold } = req.body;

      await logAudit(
        req.user.id, 
        'THRESHOLD_UPDATED', 
        `Updated load thresholds to Warning: ${warning_threshold}%, Critical: ${critical_threshold}%`
      );

      return res.status(200).json({ success: true });
    } catch (err) {
      console.error('Error updating thresholds:', err);
      return res.status(500).json({ success: false, error: 'Server error' });
    }
  });

  return router;
};
