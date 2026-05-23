const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth');

module.exports = (db) => {

  // ============================================================
  // GET /api/v1/platforms
  // Returns all platforms for a given station.
  // Requires Authentication.
  // ============================================================
  router.get('/', requireAuth, async (req, res) => {
    try {
      // If user has a station_id, use it. Otherwise, allow query param (for SUPER_ADMIN).
      let stationId = req.user.station_id || req.query.station_id;

      if (!stationId) {
        // Fallback for SUPER_ADMIN with no station assigned — pick the first station
        const firstStation = await db.query('SELECT id FROM stations LIMIT 1');
        if (firstStation.rows.length > 0) {
          stationId = firstStation.rows[0].id;
        } else {
          return res.status(400).json({
            success: false,
            error: { code: 'NO_STATIONS', message: 'No stations found in database.' }
          });
        }
      }

      // 1. Fetch platforms for this station
      const platformsResult = await db.query(
        'SELECT * FROM platforms WHERE station_id = $1 ORDER BY platform_number ASC',
        [stationId]
      );

      // 2. Fetch station name just for display purposes
      const stationResult = await db.query(
        'SELECT name FROM stations WHERE id = $1',
        [stationId]
      );

      return res.status(200).json({
        success: true,
        data: {
          station_name: stationResult.rows[0]?.name || 'Unknown Station',
          platforms: platformsResult.rows
        }
      });
    } catch (err) {
      console.error('Error fetching platforms:', err);
      return res.status(500).json({
        success: false,
        error: { code: 'SERVER_ERROR', message: 'Failed to fetch platforms.' }
      });
    }
  });

  // ============================================================
  // GET /api/v1/platforms/:id
  // Returns details for a specific platform + its gates.
  // ============================================================
  router.get('/:id', requireAuth, async (req, res) => {
    try {
      const platformId = req.params.id;

      const pResult = await db.query(
        'SELECT p.*, s.name as station_name FROM platforms p JOIN stations s ON p.station_id = s.id WHERE p.id = $1',
        [platformId]
      );

      if (pResult.rows.length === 0) {
        return res.status(404).json({ success: false, error: { message: 'Platform not found.' } });
      }

      const platform = pResult.rows[0];

      const gResult = await db.query(
        'SELECT id, gate_number, status FROM gates WHERE platform_id = $1 ORDER BY gate_number ASC',
        [platformId]
      );

      platform.gates = gResult.rows;

      return res.status(200).json({
        success: true,
        data: platform
      });
    } catch (err) {
      console.error('Error fetching platform detail:', err);
      return res.status(500).json({ success: false, error: { message: 'Server error' } });
    }
  });

  return router;
};
