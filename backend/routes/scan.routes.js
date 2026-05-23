const express = require('express');
const router = express.Router();
const socketService = require('../services/socket.service');

module.exports = (db) => {

  // ============================================================
  // POST /api/v1/scans/simulate
  // Development endpoint to simulate an NFC/QR gate scan.
  // Realistically this would be called by the IoT hardware.
  // ============================================================
  router.post('/simulate', async (req, res) => {
    try {
      const { platform_id, count } = req.body;

      if (!platform_id || typeof count !== 'number') {
        return res.status(400).json({ success: false, error: 'Missing platform_id or count' });
      }

      // Update the platform count
      const result = await db.query(`
        UPDATE platforms 
        SET current_count = current_count + $1, last_updated = NOW()
        WHERE id = $2
        RETURNING current_count, max_capacity, status
      `, [count, platform_id]);

      if (result.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Platform not found' });
      }

      const p = result.rows[0];

      // Update status dynamically if needed
      let newStatus = p.status;
      if (p.current_count >= p.max_capacity * 0.85) newStatus = 'CRITICAL';
      else if (p.current_count >= p.max_capacity * 0.5) newStatus = 'MODERATE';
      else newStatus = 'NORMAL';

      if (newStatus !== p.status) {
        await db.query('UPDATE platforms SET status = $1 WHERE id = $2', [newStatus, platform_id]);
      }

      // If status is CRITICAL, ensure an active alert exists
      if (newStatus === 'CRITICAL') {
        const existingAlert = await db.query(
          "SELECT id FROM alerts WHERE platform_id = $1 AND status = 'ACTIVE'",
          [platform_id]
        );
        
        if (existingAlert.rows.length === 0) {
          // Fetch platform number because p doesn't have it
          const platformDetails = await db.query('SELECT platform_number FROM platforms WHERE id = $1', [platform_id]);
          const platformNum = platformDetails.rows[0]?.platform_number || 'Unknown';
          
          await db.query(`
            INSERT INTO alerts (platform_id, message)
            VALUES ($1, $2)
          `, [platform_id, `Platform ${platformNum} has reached critical capacity (${p.current_count} passengers). Please redirect entry flows immediately.`]);
          
          const io = socketService.getIO();
          io.emit('new_alert');
        }
      }

      // Record dummy scan event on a random gate for this platform
      const gates = await db.query('SELECT id FROM gates WHERE platform_id = $1', [platform_id]);
      if (gates.rows.length > 0) {
        const randomGate = gates.rows[Math.floor(Math.random() * gates.rows.length)];
        await db.query(`
          INSERT INTO scan_events (gate_id, scan_type) VALUES ($1, $2)
        `, [randomGate.id, count > 0 ? 'ENTRY' : 'EXIT']);
      }

      // 🔥 FIRE WEBSOCKET EVENT
      // Everyone listening in this platform's room gets the update
      const io = socketService.getIO();
      io.to(`platform_${platform_id}`).emit('scan_update', {
        platform_id,
        current_count: p.current_count,
        status: newStatus,
        change: count,
        timestamp: new Date().toISOString()
      });

      // Also broadcast globally so the dashboard gets the live update
      io.emit('scan_update', {
        platform_id,
        current_count: p.current_count,
        status: newStatus
      });

      return res.status(200).json({ success: true, current_count: p.current_count });

    } catch (err) {
      console.error('Simulate scan error:', err);
      return res.status(500).json({ success: false, error: 'Server error' });
    }
  });

  // ============================================================
  // POST /api/v1/scans/validate-ticket
  // Verifies an active ticket's QR code token, marks it USED,
  // and increments the station platform's passenger count.
  // ============================================================
  router.post('/validate-ticket', async (req, res) => {
    try {
      const { qr_token } = req.body;

      if (!qr_token) {
        return res.status(400).json({ success: false, error: 'Missing qr_token' });
      }

      // 1. Fetch active ticket (accepts either qr_token or ticket UUID id)
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      let ticketRes;
      if (uuidRegex.test(qr_token)) {
        ticketRes = await db.query(
          "SELECT * FROM tickets WHERE (qr_token = $1 OR id = $1) AND status = 'ACTIVE'",
          [qr_token]
        );
      } else {
        ticketRes = await db.query(
          "SELECT * FROM tickets WHERE qr_token = $1 AND status = 'ACTIVE'",
          [qr_token]
        );
      }

      if (ticketRes.rows.length === 0) {
        return res.status(400).json({ 
          success: false, 
          error: 'Invalid, expired, or already scanned ticket QR code.' 
        });
      }

      const ticket = ticketRes.rows[0];

      // 2. Mark ticket as USED
      await db.query(
        "UPDATE tickets SET status = 'USED' WHERE id = $1",
        [ticket.id]
      );

      // Record travel history scan in journey_scans table
      try {
        const coachesList = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
        const randomCoach = coachesList[Math.floor(Math.random() * coachesList.length)];
        const crowdList = ['Low', 'Moderate', 'High'];
        const randomCrowd = crowdList[Math.floor(Math.random() * crowdList.length)];

        await db.query(`
          INSERT INTO journey_scans (passenger_id, ticket_id, station_id, platform_number, coach_name, crowd_level)
          VALUES ($1, $2, $3, $4, $5, $6)
        `, [ticket.passenger_id, ticket.id, ticket.source_station_id, 1, randomCoach, randomCrowd]);
        console.log(`✓ Automatically logged travel scan history for passenger ${ticket.passenger_id}`);
      } catch (err) {
        console.error('Failed to log journey travel scan:', err.message);
      }

      // 3. Increment the current_count for Platform 1 of the ticket's source station
      const platformRes = await db.query(`
        UPDATE platforms 
        SET current_count = current_count + 1, last_updated = NOW()
        WHERE station_id = $1 AND platform_number = 1
        RETURNING id, current_count, max_capacity, status, platform_number
      `, [ticket.source_station_id]);

      if (platformRes.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Platform not found for this station.' });
      }

      const p = platformRes.rows[0];
      const platform_id = p.id;

      // 4. Update status dynamically based on capacity limits
      let newStatus = p.status;
      if (p.current_count >= p.max_capacity * 0.85) newStatus = 'CRITICAL';
      else if (p.current_count >= p.max_capacity * 0.5) newStatus = 'MODERATE';
      else newStatus = 'NORMAL';

      if (newStatus !== p.status) {
        await db.query('UPDATE platforms SET status = $1 WHERE id = $2', [newStatus, platform_id]);
      }

      // If status is CRITICAL, insert an active alert
      if (newStatus === 'CRITICAL') {
        const existingAlert = await db.query(
          "SELECT id FROM alerts WHERE platform_id = $1 AND status = 'ACTIVE'",
          [platform_id]
        );
        
        if (existingAlert.rows.length === 0) {
          await db.query(`
            INSERT INTO alerts (platform_id, message)
            VALUES ($1, $2)
          `, [platform_id, `Platform ${p.platform_number} has reached critical capacity (${p.current_count} passengers). Please redirect flows immediately.`]);
          
          const io = socketService.getIO();
          io.emit('new_alert');
        }
      }

      // 5. Record scan event on a gate for this platform
      const gates = await db.query('SELECT id FROM gates WHERE platform_id = $1', [platform_id]);
      if (gates.rows.length > 0) {
        const randomGate = gates.rows[Math.floor(Math.random() * gates.rows.length)];
        await db.query(`
          INSERT INTO scan_events (gate_id, scan_type) VALUES ($1, 'ENTRY')
        `, [randomGate.id]);
      }

      // 6. 🔥 BROADCAST WEBSOCKET LIVE SCANS
      const io = socketService.getIO();
      // Platform room broadcast
      io.to(`platform_${platform_id}`).emit('scan_update', {
        platform_id,
        current_count: p.current_count,
        status: newStatus,
        change: 1,
        timestamp: new Date().toISOString()
      });

      // Global broadcast
      io.emit('scan_update', {
        platform_id,
        current_count: p.current_count,
        status: newStatus
      });

      return res.status(200).json({ 
        success: true, 
        message: 'Ticket scanned successfully. Access granted!', 
        ticket_id: ticket.id,
        updated_count: p.current_count 
      });

    } catch (err) {
      console.error('Scan verification error:', err);
      return res.status(500).json({ success: false, error: 'Server error during QR scan validation.' });
    }
  });

  return router;
};
