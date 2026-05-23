require('dotenv').config();
const { Pool } = require('pg');

const db = new Pool({
  connectionString: process.env.DATABASE_URL
});

const stations = [
  // Western Line
  "Churchgate", "Marine Lines", "Charni Road", "Grant Road", "Mumbai Central", "Mahalaxmi", "Lower Parel", "Prabhadevi", "Dadar", "Matunga Road", "Mahim Junction", "Bandra", "Khar Road", "Santacruz", "Vile Parle", "Andheri", "Jogeshwari", "Ram Mandir", "Goregaon", "Malad", "Kandivli", "Borivali", "Dahisar", "Mira Road", "Bhayandar", "Naigaon", "Vasai Road", "Nalasopara", "Virar", "Vaitarna", "Saphale", "Kelve Road", "Palas", "Boisar", "Dahanu Road",
  // Central Line
  "Chhatrapati Shivaji Maharaj Terminus (CSMT)", "Masjid", "Sandhurst Road", "Byculla", "Chinchpokli", "Currey Road", "Parel", "Matunga", "Sion", "Kurla", "Vidyavihar", "Ghatkopar", "Vikhroli", "Kanjurmarg", "Bhandup", "Mulund", "Thane", "Kalwa", "Mumbra", "Diva", "Kopar", "Thakurli", "Kalyan",
  "Shahad", "Ambivli", "Titwala", "Khadavli", "Vasind", "Asangaon", "Atgaon", "Thansit", "Khardi", "Umbermali", "Kasara",
  "Vithalwadi", "Ulhasnagar", "Ambarnath", "Badlapur", "Vangani", "Shelu", "Neral", "Bhivpuri Road", "Karjat", "Palasdhari", "Kelavli", "Dolavli", "Lowjee", "Khopoli",
  // Harbour Line
  "Dockyard Road", "Reay Road", "Cotton Green", "Sewri", "Vadala Road", "Guru Tegh Bahadur Nagar", "Chunabhatti", "Tilak Nagar", "Chembur", "Govandi", "Mankhurd", "Vashi", "Sanpada", "Juinagar", "Nerul", "Seawoods-Darave", "CBD Belapur", "Kharghar", "Mansarovar", "Khandeshwar", "Panvel",
  "King's Circle", "Mahim",
  // Trans-Harbour Line
  "Digha Gaon", "Airoli", "Rabale", "Ghansoli", "Koparkhairane", "Turbhe",
  // Vasai-Diva-Uran Line
  "Juchandra", "Kaman Road", "Kharbav", "Bhiwandi Road", "Dativali", "Nilaje", "Taloja", "Navade Road", "Bamandongri", "Kharkopar", "Gavan", "Dronagiri"
];

// Deduplicate
const uniqueStations = [...new Set(stations)].sort();

async function seed() {
  try {
    console.log('Connecting to database to seed stations...');
    
    // Create stations table
    await db.query(`
      CREATE TABLE IF NOT EXISTS stations (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          name VARCHAR(255) UNIQUE NOT NULL
      );
    `);
    
    console.log('Table "stations" created or already exists.');

    // Add foreign key to access_requests if it doesn't exist
    // We already created access_requests with station_id UUID. Let's make it a foreign key.
    await db.query(`
      DO $$ BEGIN
        ALTER TABLE access_requests 
        ADD CONSTRAINT fk_access_requests_station 
        FOREIGN KEY (station_id) REFERENCES stations(id) ON DELETE SET NULL;
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    let inserted = 0;
    for (const st of uniqueStations) {
      await db.query(`
        INSERT INTO stations (name) VALUES ($1) ON CONFLICT (name) DO NOTHING;
      `, [st]);
      inserted++;
    }

    console.log(`✅ Seeded ${inserted} stations successfully!`);
  } catch (error) {
    console.error('❌ Seeding failed:', error);
  } finally {
    db.end();
  }
}

seed();
