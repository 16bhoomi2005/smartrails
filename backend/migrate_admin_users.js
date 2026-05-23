require('dotenv').config();
const { Pool } = require('pg');
const db = new Pool({ connectionString: process.env.DATABASE_URL });

async function migrate() {
  try {
    // Add missing columns to admin_users
    await db.query(`
      ALTER TABLE admin_users
        ADD COLUMN IF NOT EXISTS station_id UUID,
        ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true,
        ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMPTZ;
    `);
    console.log('✅ admin_users updated with missing columns!');
  } catch (err) {
    console.error('❌ Migration failed:', err.message);
  } finally {
    db.end();
  }
}

migrate();
