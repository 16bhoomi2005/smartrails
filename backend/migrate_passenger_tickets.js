require('dotenv').config();
const { Pool } = require('pg');
const db = new Pool({ connectionString: process.env.DATABASE_URL });

async function migrate() {
  try {
    console.log('Connecting to database for passenger & tickets migration...');

    // 1. Create passengers table
    await db.query(`
      CREATE TABLE IF NOT EXISTS passengers (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        phone VARCHAR(20) UNIQUE NOT NULL,
        name VARCHAR(255) NOT NULL,
        balance DECIMAL(10, 2) DEFAULT 150.00,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('✅ passengers table created!');

    // 2. Create tickets table
    await db.query(`
      CREATE TABLE IF NOT EXISTS tickets (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        passenger_id UUID NOT NULL REFERENCES passengers(id) ON DELETE CASCADE,
        source_station_id UUID NOT NULL REFERENCES stations(id) ON DELETE CASCADE,
        destination_station_id UUID REFERENCES stations(id) ON DELETE CASCADE, -- NULL for platform pass
        fare DECIMAL(10, 2) NOT NULL,
        type VARCHAR(20) NOT NULL, -- SINGLE, RETURN, PLATFORM
        status VARCHAR(20) DEFAULT 'ACTIVE', -- ACTIVE, USED, EXPIRED
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
        expires_at TIMESTAMPTZ NOT NULL,
        qr_token TEXT NOT NULL
      );
    `);
    console.log('✅ tickets table created!');

  } catch (err) {
    console.error('❌ Migration failed:', err.message);
  } finally {
    db.end();
  }
}

migrate();
