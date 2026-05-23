const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth');
const socketService = require('../services/socket.service');

module.exports = (db) => {

  // ============================================================
  // GET /api/v1/alerts
  // Fetch active or acknowledged alerts for the station
  // ============================================================
  router.get('/', requireAuth, async (req, res) => {
    try {
      let stationId = req.user.station_id || req.query.station_id;

      if (!stationId) {
        // Fallback for SUPER_ADMIN with no station assigned
        const firstStation = await db.query('SELECT id FROM stations LIMIT 1');
        if (firstStation.rows.length === 0) {
          return res.status(200).json({ success: true, data: [] });
        }
        stationId = firstStation.rows[0].id;
      }

      const result = await db.query(`
        SELECT 
          a.id, a.type, a.status, a.message, a.created_at, a.acknowledged_at,
          p.platform_number,
          u.email as acknowledged_by_email
        FROM alerts a
        JOIN platforms p ON a.platform_id = p.id
        LEFT JOIN admin_users u ON a.acknowledged_by = u.id
        WHERE p.station_id = $1 AND a.status IN ('ACTIVE', 'ACKNOWLEDGED')
        ORDER BY a.created_at DESC
      `, [stationId]);

      return res.status(200).json({ success: true, data: result.rows });
    } catch (err) {
      console.error('Error fetching alerts:', err);
      return res.status(500).json({ success: false, error: 'Server error' });
    }
  });

  // ============================================================
  // PUT /api/v1/alerts/:id/acknowledge
  // Mark an alert as acknowledged by the current user
  // ============================================================
  router.put('/:id/acknowledge', requireAuth, async (req, res) => {
    try {
      const { id } = req.params;

      const result = await db.query(`
        UPDATE alerts 
        SET status = 'ACKNOWLEDGED', acknowledged_at = NOW(), acknowledged_by = $1
        WHERE id = $2 AND status = 'ACTIVE'
        RETURNING *
      `, [req.user.id, id]);

      if (result.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Active alert not found' });
      }

      // Notify connected clients via WebSocket
      const alert = result.rows[0];
      const io = socketService.getIO();
      // We could emit to a station-specific room if we had one, but we'll just broadcast for now
      io.emit('alert_updated', { alert_id: id, status: 'ACKNOWLEDGED' });

      return res.status(200).json({ success: true, data: alert });
    } catch (err) {
      console.error('Error acknowledging alert:', err);
      return res.status(500).json({ success: false, error: 'Server error' });
    }
  });

  // ============================================================
  // PUT /api/v1/alerts/:id/resolve
  // Mark an alert as fully resolved
  // ============================================================
  router.put('/:id/resolve', requireAuth, async (req, res) => {
    try {
      const { id } = req.params;

      const result = await db.query(`
        UPDATE alerts 
        SET status = 'RESOLVED', resolved_at = NOW()
        WHERE id = $1
        RETURNING *
      `, [id]);

      if (result.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Alert not found' });
      }

      const io = socketService.getIO();
      io.emit('alert_updated', { alert_id: id, status: 'RESOLVED' });

      return res.status(200).json({ success: true });
    } catch (err) {
      console.error('Error resolving alert:', err);
      return res.status(500).json({ success: false, error: 'Server error' });
    }
  });

  return router;
};
