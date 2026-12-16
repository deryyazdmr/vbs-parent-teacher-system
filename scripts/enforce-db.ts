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
    console.log("--- Enforcing Database Structure via Raw SQL ---");
    
    // 1. Fix Attendance table
    console.log("Fixing Attendance table...");
    await pool.query(`
      ALTER TABLE "Attendance" 
      ALTER COLUMN "date" TYPE DATE USING date::date,
      ADD COLUMN IF NOT EXISTS "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP;
    `);
    
    // 2. Fix Homework table
    console.log("Fixing Homework table...");
    await pool.query(`
      ALTER TABLE "Homework" 
      ALTER COLUMN "dueDate" TYPE DATE USING "dueDate"::date;
    `);

    // 3. Add Unique Constraint to Attendance
    console.log("Adding unique constraint to Attendance...");
    await pool.query(`
      ALTER TABLE "Attendance" 
      DROP CONSTRAINT IF EXISTS "attendance_id",
      ADD CONSTRAINT "attendance_id" UNIQUE ("studentId", "classroomId", "date");
    `);

    console.log("--- DB Structure Enforcement Complete ---");
  } catch (error) {
    console.error("SQL Enforcement Error:", error);
  } finally {
    await pool.end();
  }
}

main();
