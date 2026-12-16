import "dotenv/config";
import { Pool } from "pg";

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    console.error("DATABASE_URL is not defined");
    return;
  }

  const pool = new Pool({
    connectionString,
    ssl: { rejectUnauthorized: false },
  });

  try {
    const res = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'Attendance'
    `);
    
    console.log("--- Attendance Table Columns ---");
    res.rows.forEach(row => {
      console.log(`${row.column_name}: ${row.data_type}`);
    });
    console.log("--------------------------------");
  } catch (error) {
    console.error("SQL Error:", error);
  } finally {
    await pool.end();
  }
}

main();
