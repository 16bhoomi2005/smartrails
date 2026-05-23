require('dotenv').config();
const { Pool } = require('pg');
const db = new Pool({ connectionString: process.env.DATABASE_URL });

async function migrate() {
  try {
    // 1. Create platforms table
    await db.query(`
      CREATE TABLE IF NOT EXISTS platforms (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        station_id UUID NOT NULL REFERENCES stations(id) ON DELETE CASCADE,
        platform_number INT NOT NULL,
        current_count INT DEFAULT 0,
        max_capacity INT NOT NULL,
        status VARCHAR(20) DEFAULT 'NORMAL',
        last_updated TIMESTAMPTZ DEFAULT NOW(),
        UNIQUE(station_id, platform_number)
      );
    `);
    console.log('✅ platforms table created!');

    // 2. Seed some dummy data for all stations so the dashboard has something to show
    const stations = await db.query('SELECT id FROM stations');
    let seeded = 0;
    
    for (const s of stations.rows) {
      // Create 4 platforms for each station with some random data
      const capacities = [500, 600, 400, 500];
      const counts = [
        Math.floor(Math.random() * 200) + 50,  // NORMAL
        Math.floor(Math.random() * 150) + 400, // CRITICAL
        Math.floor(Math.random() * 200) + 200, // MODERATE
        Math.floor(Math.random() * 100) + 20  // NORMAL
      ];
      
      const statuses = [];
      for (let i = 0; i < 4; i++) {
        let status = 'NORMAL';
        if (counts[i] >= capacities[i] * 0.85) status = 'CRITICAL';
        else if (counts[i] >= capacities[i] * 0.5) status = 'MODERATE';
        statuses.push(status);
      }

      await db.query(`
        INSERT INTO platforms (station_id, platform_number, current_count, max_capacity, status)
        VALUES 
          ($1, 1, $2, $6, $10),
          ($1, 2, $3, $7, $11),
          ($1, 3, $4, $8, $12),
          ($1, 4, $5, $9, $13)
        ON CONFLICT (station_id, platform_number) DO NOTHING
      `, [
        s.id,
        counts[0], counts[1], counts[2], counts[3],
        capacities[0], capacities[1], capacities[2], capacities[3],
        statuses[0], statuses[1], statuses[2], statuses[3]
      ]);
      seeded++;
    }

    console.log(`✅ Seeded platforms for ${seeded} stations!`);
  } catch (err) {
    console.error('❌ Migration failed:', err.message);
  } finally {
    db.end();
  }
}

migrate();
