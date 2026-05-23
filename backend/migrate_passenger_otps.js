require('dotenv').config();
const { Pool } = require('pg');

const db = new Pool({
  connectionString: process.env.DATABASE_URL
});

async function migrate() {
  try {
    console.log('Connecting to database...');
    
    // Create passenger_otps table
    await db.query(`
      CREATE TABLE IF NOT EXISTS passenger_otps (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          phone VARCHAR(20) NOT NULL,
          otp_hash VARCHAR(255) NOT NULL,
          expires_at TIMESTAMPTZ NOT NULL,
          created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      );
    `);

    console.log('✅ passenger_otps table created successfully!');
  } catch (error) {
    console.error('❌ Migration failed:', error);
  } finally {
    db.end();
  }
}

migrate();
