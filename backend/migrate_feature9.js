require('dotenv').config();
const { Pool } = require('pg');
const db = new Pool({ connectionString: process.env.DATABASE_URL });

async function migrate() {
  try {
    // Create audit_logs table
    await db.query(`
      CREATE TABLE IF NOT EXISTS audit_logs (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES admin_users(id) ON DELETE SET NULL,
        action VARCHAR(100) NOT NULL, -- e.g., 'USER_DEACTIVATED', 'ROLE_CHANGED', 'THRESHOLD_UPDATED'
        details TEXT NOT NULL,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);
    console.log('✅ audit_logs table created!');

  } catch (err) {
    console.error('❌ Migration failed:', err.message);
  } finally {
    db.end();
  }
}

migrate();
