const express = require('express');
const jwt = require('jsonwebtoken');
const router = express.Router();

module.exports = (db) => {

  // Middleware to authenticate passenger requests
  function requirePassengerAuth(req, res, next) {
    const authHeader = req.headers['authorization'];
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'No authorization token provided.' }
      });
    }

    const token = authHeader.split(' ')[1];
    const jwtSecret = process.env.JWT_SECRET || 'smart_rails_passenger_secret_jwt';

    try {
      const decoded = jwt.verify(token, jwtSecret);
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!decoded.passengerId || !uuidRegex.test(decoded.passengerId)) {
        return res.status(401).json({
          success: false,
          error: { code: 'INVALID_TOKEN', message: 'Session contains invalid session data.' }
        });
      }
      req.passenger = { id: decoded.passengerId };
      next();
    } catch (err) {
      return res.status(401).json({
        success: false,
        error: { code: 'INVALID_TOKEN', message: 'Token verification failed. Please login again.' }
      });
    }
  }

  // GET /api/v1/history
  // Fetches travel history logs with support for page-based infinite scroll and filters
  router.get('/', requirePassengerAuth, async (req, res) => {
    try {
      const passengerId = req.passenger.id;
      
      let page = parseInt(req.query.page) || 1;
      let limit = parseInt(req.query.limit) || 10;
      const offset = (page - 1) * limit;

      const stationId = req.query.station_id || null;
      const startDate = req.query.start_date || null;
      const endDate = req.query.end_date || null;

      // 1. Auto-seed mock data if history is completely empty for this passenger
      const countCheck = await db.query(
        'SELECT COUNT(*)::integer AS count FROM journey_scans WHERE passenger_id = $1',
        [passengerId]
      );

      if (countCheck.rows[0].count === 0) {
        console.log(`⚡ Seeding travel history for passenger ${passengerId}...`);
        
        const stationsRes = await db.query('SELECT id, name FROM stations');
        const stations = stationsRes.rows;

        if (stations.length > 0) {
          const coaches = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
          const crowds = ['Low', 'Moderate', 'High'];

          // Generate 22 historical journeys spread over the last 30 days
          for (let i = 0; i < 22; i++) {
            const date = new Date(Date.now() - i * 1.35 * 24 * 60 * 60 * 1000 - Math.random() * 6 * 60 * 60 * 1000);
            
            // dadar / specific station if present
            const randomStation = stations[Math.floor(Math.random() * stations.length)];
            const platform = Math.floor(Math.random() * 3) + 1; // platform 1, 2 or 3
            const coach = coaches[Math.floor(Math.random() * coaches.length)];
            
            // skew crowd weights towards Low and Moderate for best guidelines representation
            let crowd = 'Low';
            const roll = Math.random();
            if (roll > 0.8) crowd = 'High';
            else if (roll > 0.4) crowd = 'Moderate';

            await db.query(
              `INSERT INTO journey_scans (passenger_id, station_id, platform_number, coach_name, crowd_level, scanned_at)
               VALUES ($1, $2, $3, $4, $5, $6)`,
              [passengerId, randomStation.id, platform, coach, crowd, date]
            );
          }
          console.log(`✓ Seeding finished! Seeded 22 rows of travel history.`);
        }
      }

      // 2. Query monthly summary counts
      const summaryRes = await db.query(`
        SELECT COUNT(*)::integer AS monthly_count
        FROM journey_scans
        WHERE passenger_id = $1 AND scanned_at >= NOW() - INTERVAL '30 days'
      `, [passengerId]);

      const monthlyCount = summaryRes.rows[0]?.monthly_count || 0;

      // Find average crowd level (most frequent)
      const avgCrowdRes = await db.query(`
        SELECT crowd_level, COUNT(*) AS count
        FROM journey_scans
        WHERE passenger_id = $1 AND scanned_at >= NOW() - INTERVAL '30 days'
        GROUP BY crowd_level
        ORDER BY count DESC
        LIMIT 1
      `, [passengerId]);

      const avgCrowd = avgCrowdRes.rows[0]?.crowd_level || 'Low';

      // 3. Construct filtered paginated list
      let queryParams = [passengerId];
      let filterSql = '';
      let paramIndex = 2;

      if (stationId) {
        filterSql += ` AND j.station_id = $${paramIndex++}`;
        queryParams.push(stationId);
      }

      if (startDate) {
        filterSql += ` AND j.scanned_at >= $${paramIndex++}`;
        queryParams.push(new Date(startDate));
      }

      if (endDate) {
        filterSql += ` AND j.scanned_at <= $${paramIndex++}`;
        queryParams.push(new Date(endDate));
      }

      const listQuery = `
        SELECT j.id, j.platform_number, j.coach_name, j.crowd_level, j.scanned_at, s.name AS station_name
        FROM journey_scans j
        JOIN stations s ON j.station_id = s.id
        WHERE j.passenger_id = $1
        ${filterSql}
        ORDER BY j.scanned_at DESC
        LIMIT $${paramIndex++} OFFSET $${paramIndex++}
      `;

      queryParams.push(limit, offset);

      const listRes = await db.query(listQuery, queryParams);

      return res.status(200).json({
        success: true,
        summary: {
          monthlyCount,
          avgCrowd
        },
        journeys: listRes.rows.map((row) => ({
          id: row.id,
          platformNumber: row.platform_number,
          coachName: row.coach_name,
          crowdLevel: row.crowd_level,
          scannedAt: row.scanned_at,
          stationName: row.station_name
        })),
        pagination: {
          page,
          limit
        }
      });

    } catch (err) {
      console.error('History retrieval error:', err.message);
      return res.status(500).json({
        success: false,
        error: { code: 'SERVER_ERROR', message: 'Error retrieving travel history.' }
      });
    }
  });

  return router;
};
