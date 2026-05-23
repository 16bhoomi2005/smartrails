const express = require('express');
const router = express.Router();

module.exports = (db) => {
  // GET /api/v1/stations
  router.get('/', async (req, res) => {
    try {
      const result = await db.query('SELECT id, name FROM stations ORDER BY name ASC');
      
      return res.status(200).json({
        success: true,
        data: result.rows
      });
    } catch (error) {
      console.error('Error fetching stations:', error);
      return res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: 'An error occurred while fetching stations.'
        }
      });
    }
  });

  return router;
};
