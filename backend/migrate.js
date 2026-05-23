require('dotenv').config();
const { Pool } = require('pg');

const db = new Pool({
  connectionString: process.env.DATABASE_URL
});

async function migrate() {
  try {
    console.log('Connecting to database...');
    
    // Create ENUM for request_status if it doesn't exist
    await db.query(`
      DO $$ BEGIN
          CREATE TYPE request_status AS ENUM ('PENDING', 'APPROVED', 'REJECTED');
      EXCEPTION
          WHEN duplicate_object THEN null;
      END $$;
    `);
    
    // Create access_requests table
    await db.query(`
      CREATE TABLE IF NOT EXISTS access_requests (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          full_name VARCHAR(255) NOT NULL,
          email VARCHAR(255) NOT NULL,
          station_id UUID,
          role_requested VARCHAR(50) NOT NULL,
          reason TEXT NOT NULL,
          status request_status DEFAULT 'PENDING',
          reviewed_by UUID,
          reviewed_at TIMESTAMPTZ,
          created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      );
    `);

    console.log('✅ access_requests table created successfully!');
  } catch (error) {
    console.error('❌ Migration failed:', error);
  } finally {
    db.end();
  }
}

migrate();
