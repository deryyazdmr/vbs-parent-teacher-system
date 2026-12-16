import "dotenv/config";
import { Pool } from "pg";

async function main() {
  const connectionString = process.env.DATABASE_URL;
  const pool = new Pool({
    connectionString,
    ssl: { rejectUnauthorized: false },
  });

  try {
    const res = await pool.query("SELECT current_database() as db, current_schema() as schema, current_user as user");
    console.log("Connection Info:", res.rows[0]);

    const tables = await pool.query("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'");
    console.log("Tables in public:", tables.rows.map(r => r.table_name));

    const homeworkCols = await pool.query("SELECT column_name FROM information_schema.columns WHERE table_name = 'Homework'");
    console.log("Homework columns:", homeworkCols.rows.map(r => r.column_name));

  } catch (e) {
    console.error(e);
  } finally {
    await pool.end();
  }
}

main();
