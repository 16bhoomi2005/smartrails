require('dotenv').config();
const { Pool } = require('pg');
const bcrypt = require('bcrypt');
const db = new Pool({ connectionString: process.env.DATABASE_URL });

async function resetPassword() {
  try {
    const passwordHash = await bcrypt.hash('Password@123', 10);
    await db.query(
      "UPDATE admin_users SET password_hash = $1 WHERE email = 'admin@railways.gov.in'",
      [passwordHash]
    );
    console.log('✅ Admin password has been securely reset to Password@123!');
  } catch (err) {
    console.error('Error resetting password:', err.message);
  } finally {
    db.end();
  }
}

resetPassword();
