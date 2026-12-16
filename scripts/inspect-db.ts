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
    console.log("--- Comprehensive Database Inspection ---");
    
    const tables = ['User', 'Student', 'Parent', 'Attendance', 'Homework', 'Classroom', 'Subject', 'School'];
    
    for (const table of tables) {
      console.log(`\nTable: ${table}`);
      const res = await pool.query(`
        SELECT table_schema, column_name, data_type, is_nullable, column_default
        FROM information_schema.columns 
        WHERE table_name = $1
        ORDER BY table_schema, column_name
      `, [table]);
      
      if (res.rows.length === 0) {
        console.log("  [!] TABLE MISSING");
      } else {
        res.rows.forEach(row => {
          console.log(`  [${row.table_schema}] - ${row.column_name}: ${row.data_type} (${row.is_nullable === 'YES' ? 'null' : 'not null'})${row.column_default ? ' [default: ' + row.column_default + ']' : ''}`);
        });
      }
    }
    
    console.log("\n--- Inspection Complete ---");
  } catch (error) {
    console.error("Inspection Error:", error);
  } finally {
    await pool.end();
  }
}

main();
