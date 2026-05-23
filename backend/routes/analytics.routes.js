const express = require('express');
const router = express.Router();
const { requireAuth, requireRole } = require('../middleware/auth');

module.exports = (db) => {

  // ============================================================
  // GET /api/v1/analytics/summary
  // Fetches historical aggregations for hourly footfall, busy platforms, and heatmaps
  // ============================================================
  router.get('/summary', requireAuth, requireRole('SUPER_ADMIN', 'STATION_MASTER'), async (req, res) => {
    try {
      let stationId = req.user.station_id || req.query.station_id;

      if (!stationId) {
        // Fallback for SUPER_ADMIN
        const firstStation = await db.query('SELECT id FROM stations LIMIT 1');
        if (firstStation.rows.length === 0) return res.status(200).json({ success: true, data: {} });
        stationId = firstStation.rows[0].id;
      }

      // 1. Fetch top 5 busiest platforms based on current occupancy
      const busiestPlatforms = await db.query(`
        SELECT platform_number, current_count, max_capacity
        FROM platforms
        WHERE station_id = $1
        ORDER BY current_count DESC
        LIMIT 5
      `, [stationId]);

      // 2. Mock Daily Hourly Footfall (Actual vs Forecast)
      // Generates beautiful realistic curves for peak hours (8 AM - 10 AM, 5 PM - 7 PM)
      const hourlyData = [
        { hour: '06:00', actual: 450, forecast: 500 },
        { hour: '08:00', actual: 2800, forecast: 2600 },
        { hour: '10:00', actual: 1900, forecast: 2100 },
        { hour: '12:00', actual: 1200, forecast: 1300 },
        { hour: '14:00', actual: 1400, forecast: 1350 },
        { hour: '16:00', actual: 2100, forecast: 2300 },
        { hour: '18:00', actual: 3400, forecast: 3200 },
        { hour: '20:00', actual: 1800, forecast: 1950 },
        { hour: '22:00', actual: 800, forecast: 900 }
      ];

      // 3. Peak Hour Heatmap Data (Mocked but structured for hour x day_of_week)
      // Days: 0 (Sun) to 6 (Sat)
      // Hours: 8, 12, 16, 18, 21
      const heatmap = [];
      const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
      const timeSlots = ['08:00', '12:00', '16:00', '18:00', '21:00'];

      days.forEach(day => {
        timeSlots.forEach(time => {
          let value = Math.floor(Math.random() * 40) + 10; // low density base
          if (time === '08:00' || time === '18:00') {
            value += 40; // Peak hours multiplier
          }
          if (day === 'Sat' || day === 'Sun') {
            value -= 20; // Weekend drop
          }
          heatmap.push({ day, time, value: Math.max(10, value) });
        });
      });

      return res.status(200).json({
        success: true,
        data: {
          busiest_platforms: busiestPlatforms.rows,
          hourly_footfall: hourlyData,
          heatmap
        }
      });

    } catch (err) {
      console.error('Analytics fetch error:', err);
      return res.status(500).json({ success: false, error: 'Server error' });
    }
  });

  // ============================================================
  // GET /api/v1/analytics/export
  // Exports scan event logs as CSV
  // ============================================================
  router.get('/export', requireAuth, requireRole('SUPER_ADMIN', 'STATION_MASTER'), async (req, res) => {
    try {
      let stationId = req.user.station_id || req.query.station_id;

      if (!stationId) {
        const firstStation = await db.query('SELECT id FROM stations LIMIT 1');
        stationId = firstStation.rows[0]?.id;
      }

      // Fetch scan events joined with platform and gate details
      const result = await db.query(`
        SELECT 
          s.scan_time, s.scan_type,
          g.gate_number,
          p.platform_number
        FROM scan_events s
        JOIN gates g ON s.gate_id = g.id
        JOIN platforms p ON g.platform_id = p.id
        WHERE p.station_id = $1
        ORDER BY s.scan_time DESC
        LIMIT 1000
      `, [stationId]);

      // Generate CSV string
      let csvContent = 'Scan Time,Scan Type,Gate Number,Platform Number\n';
      
      result.rows.forEach(row => {
        csvContent += `"${row.scan_time.toISOString()}","${row.scan_type}","${row.gate_number}",${row.platform_number}\n`;
      });

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=scan_history.csv');
      return res.status(200).send(csvContent);

    } catch (err) {
      console.error('CSV Export error:', err);
      return res.status(500).json({ success: false, error: 'Server error' });
    }
  });

  return router;
};
