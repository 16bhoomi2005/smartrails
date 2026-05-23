const express = require('express');
const bcrypt = require('bcrypt');
const router = express.Router();
const { requireAuth, requireRole } = require('../middleware/auth');
const { sendApprovalEmail } = require('../services/email.service');

// Helper: generate a random temp password like "Rails#X8kP2m"
function generateTempPassword() {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  let pass = 'Rails#';
  for (let i = 0; i < 6; i++) {
    pass += chars[Math.floor(Math.random() * chars.length)];
  }
  return pass;
}

module.exports = (db) => {

  // ============================================================
  // GET /api/v1/admin/requests
  // Returns all PENDING access requests joined with station name
  // Protected: SUPER_ADMIN only
  // ============================================================
  router.get('/requests', requireAuth, requireRole('SUPER_ADMIN'), async (req, res) => {
    try {
      const result = await db.query(`
        SELECT 
          ar.id,
          ar.full_name,
          ar.email,
          ar.role_requested,
          ar.reason,
          ar.status,
          ar.created_at,
          s.name AS station_name
        FROM access_requests ar
        LEFT JOIN stations s ON ar.station_id = s.id
        WHERE ar.status = 'PENDING'
        ORDER BY ar.created_at ASC
      `);

      return res.status(200).json({ success: true, data: result.rows });
    } catch (err) {
      console.error('Error fetching requests:', err);
      return res.status(500).json({
        success: false,
        error: { code: 'SERVER_ERROR', message: 'Failed to fetch requests.' }
      });
    }
  });

  // ============================================================
  // PATCH /api/v1/admin/requests/:id/approve
  // 1. Auto-generates a temp password
  // 2. Creates admin_users row
  // 3. Updates request status → APPROVED
  // Protected: SUPER_ADMIN only
  // ============================================================
  router.patch('/requests/:id/approve', requireAuth, requireRole('SUPER_ADMIN'), async (req, res) => {
    const { id } = req.params;

    try {
      // 1. Fetch the request
      const reqResult = await db.query(
        'SELECT * FROM access_requests WHERE id = $1 AND status = $2',
        [id, 'PENDING']
      );

      if (reqResult.rows.length === 0) {
        return res.status(404).json({
          success: false,
          error: { code: 'NOT_FOUND', message: 'Pending request not found.' }
        });
      }

      const request = reqResult.rows[0];

      // 2. Generate and hash temp password
      const tempPassword = generateTempPassword();
      const passwordHash = await bcrypt.hash(tempPassword, 10);

      // 3. Create admin_users row
      await db.query(`
        INSERT INTO admin_users (email, password_hash, role, station_id, is_active)
        VALUES ($1, $2, $3, $4, true)
        ON CONFLICT (email) DO NOTHING
      `, [request.email, passwordHash, request.role_requested, request.station_id]);

      // 4. Update request status → APPROVED
      await db.query(`
        UPDATE access_requests
        SET status = 'APPROVED', reviewed_by = $1, reviewed_at = NOW()
        WHERE id = $2
      `, [req.user.id, id]);

      // 5. Send approval email with temp password
      try {
        await sendApprovalEmail({
          to: request.email,
          fullName: request.full_name,
          role: request.role_requested,
          tempPassword
        });
        console.log(`✉ Approval email sent to ${request.email}`);
      } catch (mailErr) {
        console.error('Email send failed (non-fatal):', mailErr.message);
      }

      console.log(`✓ Approved: ${request.email} as ${request.role_requested}`);

      return res.status(200).json({
        success: true,
        data: {
          email: request.email,
          role: request.role_requested,
          tempPassword // Show once to admin
        }
      });

    } catch (err) {
      console.error('Error approving request:', err);
      return res.status(500).json({
        success: false,
        error: { code: 'SERVER_ERROR', message: 'Failed to approve request.' }
      });
    }
  });

  // ============================================================
  // PATCH /api/v1/admin/requests/:id/reject
  // Updates request status → REJECTED
  // Protected: SUPER_ADMIN only
  // ============================================================
  router.patch('/requests/:id/reject', requireAuth, requireRole('SUPER_ADMIN'), async (req, res) => {
    const { id } = req.params;

    try {
      const result = await db.query(`
        UPDATE access_requests
        SET status = 'REJECTED', reviewed_by = $1, reviewed_at = NOW()
        WHERE id = $2 AND status = 'PENDING'
        RETURNING id
      `, [req.user.id, id]);

      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          error: { code: 'NOT_FOUND', message: 'Pending request not found.' }
        });
      }

      console.log(`✗ Rejected request: ${id}`);

      return res.status(200).json({ success: true });

    } catch (err) {
      console.error('Error rejecting request:', err);
      return res.status(500).json({
        success: false,
        error: { code: 'SERVER_ERROR', message: 'Failed to reject request.' }
      });
    }
  });

  return router;
};
