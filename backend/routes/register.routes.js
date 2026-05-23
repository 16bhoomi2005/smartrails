const express = require('express');
const router = express.Router();

module.exports = (db) => {
  // POST /api/v1/access-requests
  router.post('/', async (req, res) => {
    try {
      const { full_name, email, station_id, role_requested, reason } = req.body;

      if (!full_name || !email || !role_requested || !reason) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'MISSING_FIELDS',
            message: 'Please fill out all required fields'
          }
        });
      }

      const result = await db.query(
        `INSERT INTO access_requests 
         (full_name, email, station_id, role_requested, reason) 
         VALUES ($1, $2, $3, $4, $5) 
         RETURNING id, status, created_at`,
        [full_name, email, station_id || null, role_requested, reason]
      );

      return res.status(201).json({
        success: true,
        data: result.rows[0]
      });

    } catch (error) {
      console.error('Error creating access request:', error);
      return res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: 'An error occurred while submitting your request.'
        }
      });
    }
  });

  return router;
};
