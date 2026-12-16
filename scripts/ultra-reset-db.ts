import "dotenv/config";
import { Pool } from "pg";

async function main() {
  const connectionString = process.env.DATABASE_URL;
  const pool = new Pool({
    connectionString,
    ssl: { rejectUnauthorized: false },
  });

  try {
    console.log("--- STARTING ULTRA DESTRUCTIVE RESET ---");
    
    // Drop all tables in public schema
    const tablesRes = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
    `);
    
    const tables = tablesRes.rows.map(r => `"${r.table_name}"`).join(", ");
    if (tables) {
       console.log(`Dropping tables: ${tables}`);
       await pool.query(`DROP TABLE IF EXISTS ${tables} CASCADE`);
    }

    // Drop all types in public schema
    const typesRes = await pool.query(`
      SELECT typname FROM pg_type t 
      JOIN pg_namespace n ON n.oid = t.typnamespace 
      WHERE n.nspname = 'public' AND t.typtype = 'e'
    `);
    
    for (const row of typesRes.rows) {
      console.log(`Dropping type: ${row.typname}`);
      await pool.query(`DROP TYPE IF EXISTS "${row.typname}" CASCADE`);
    }

    console.log("--- DATABASE IS NOW COMPLETELY EMPTY ---");
  } catch (e) {
    console.error("Reset Error:", e);
  } finally {
    await pool.end();
  }
}

main();
