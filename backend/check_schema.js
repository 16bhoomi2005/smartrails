require('dotenv').config();
const { Pool } = require('pg');
const db = new Pool({ connectionString: process.env.DATABASE_URL });

db.query(`
  SELECT column_name, data_type 
  FROM information_schema.columns 
  WHERE table_name = 'admin_users' 
  ORDER BY ordinal_position
`).then(r => {
  console.log('admin_users columns:');
  console.log(JSON.stringify(r.rows, null, 2));
  db.end();
}).catch(e => { console.error(e); db.end(); });
