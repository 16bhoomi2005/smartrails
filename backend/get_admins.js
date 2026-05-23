require('dotenv').config();
const { Pool } = require('pg');
const db = new Pool({ connectionString: process.env.DATABASE_URL });

async function getAdmins() {
  try {
    const result = await db.query('SELECT id, email, role FROM admin_users');
    console.log('--- REGISTERED ADMINISTRATORS ---');
    console.log(result.rows);
  } catch (err) {
    console.error('Error querying admin users:', err.message);
  } finally {
    db.end();
  }
}

getAdmins();
