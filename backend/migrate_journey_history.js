require('dotenv').config();
const { Pool } = require('pg');
const db = new Pool({ connectionString: process.env.DATABASE_URL });

async function migrate() {
  try {
    console.log('Connecting to database for journey history table migration...');

    // Create journey_scans table
    await db.query(`
      CREATE TABLE IF NOT EXISTS journey_scans (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        passenger_id UUID NOT NULL REFERENCES passengers(id) ON DELETE CASCADE,
        ticket_id UUID REFERENCES tickets(id) ON DELETE SET NULL,
        station_id UUID NOT NULL REFERENCES stations(id) ON DELETE CASCADE,
        platform_number INTEGER NOT NULL,
        coach_name VARCHAR(10) NOT NULL,
        crowd_level VARCHAR(20) NOT NULL, -- Low, Moderate, High
        scanned_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('✅ journey_scans table created successfully!');

    // Add indexes for high-performance sorting and filtering
    await db.query('CREATE INDEX IF NOT EXISTS idx_journey_scans_passenger ON journey_scans(passenger_id);');
    await db.query('CREATE INDEX IF NOT EXISTS idx_journey_scans_scanned_at ON journey_scans(scanned_at DESC);');
    console.log('✅ Indexes created successfully!');

  } catch (err) {
    console.error('❌ Journey history migration failed:', err.message);
  } finally {
    db.end();
  }
}

migrate();
