require('dotenv').config();
const { Pool } = require('pg');
const db = new Pool({ connectionString: process.env.DATABASE_URL });

async function migrate() {
  try {
    // 1. Create alerts table
    await db.query(`
      CREATE TABLE IF NOT EXISTS alerts (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        platform_id UUID NOT NULL REFERENCES platforms(id) ON DELETE CASCADE,
        type VARCHAR(50) NOT NULL DEFAULT 'CROWD_CRITICAL',
        status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE', -- ACTIVE, ACKNOWLEDGED, RESOLVED
        message TEXT NOT NULL,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        acknowledged_at TIMESTAMPTZ,
        acknowledged_by UUID REFERENCES admin_users(id) ON DELETE SET NULL,
        resolved_at TIMESTAMPTZ
      );
    `);
    console.log('✅ alerts table created!');

  } catch (err) {
    console.error('❌ Migration failed:', err.message);
  } finally {
    db.end();
  }
}

migrate();
