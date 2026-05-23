require('dotenv').config();
const { Pool } = require('pg');
const db = new Pool({ connectionString: process.env.DATABASE_URL });

async function migrate() {
  try {
    // 1. Create gates table
    await db.query(`
      CREATE TABLE IF NOT EXISTS gates (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        platform_id UUID NOT NULL REFERENCES platforms(id) ON DELETE CASCADE,
        gate_number VARCHAR(10) NOT NULL,
        status VARCHAR(20) DEFAULT 'OPEN',
        UNIQUE(platform_id, gate_number)
      );
    `);
    console.log('✅ gates table created!');

    // 2. Create scan_events table
    await db.query(`
      CREATE TABLE IF NOT EXISTS scan_events (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        gate_id UUID NOT NULL REFERENCES gates(id) ON DELETE CASCADE,
        scan_time TIMESTAMPTZ DEFAULT NOW(),
        scan_type VARCHAR(10) DEFAULT 'ENTRY' -- ENTRY or EXIT
      );
    `);
    console.log('✅ scan_events table created!');

    // 3. Seed gates for existing platforms
    const platforms = await db.query('SELECT id FROM platforms');
    let seededGates = 0;
    
    for (const p of platforms.rows) {
      await db.query(`
        INSERT INTO gates (platform_id, gate_number)
        VALUES 
          ($1, 'A1'), ($1, 'A2'), ($1, 'B1'), ($1, 'B2')
        ON CONFLICT DO NOTHING
      `, [p.id]);
      seededGates += 4;
    }
    
    console.log(`✅ Seeded ${seededGates} gates!`);

  } catch (err) {
    console.error('❌ Migration failed:', err.message);
  } finally {
    db.end();
  }
}

migrate();
