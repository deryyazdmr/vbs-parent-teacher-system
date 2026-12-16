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
    console.log("--- FORCE DATABASE SCHEMA SYNCHRONIZATION ---");
    
    // 1. Ensure Enum Types exist
    console.log("Setting up Enums...");
    await pool.query(`
      DO $$ BEGIN
        CREATE TYPE "HomeworkStatus" AS ENUM ('PENDING', 'COMPLETED');
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;

      DO $$ BEGIN
        CREATE TYPE "AttendanceStatus" AS ENUM ('PRESENT', 'ABSENT', 'LATE');
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    // 2. Drop inconsistent tables
    console.log("Dropping inconsistent tables (Homework, Attendance)...");
    await pool.query('DROP TABLE IF EXISTS "Homework" CASCADE');
    await pool.query('DROP TABLE IF EXISTS "Attendance" CASCADE');

    // 3. Create Attendance table exactly matching schema.prisma
    console.log("Recreating Attendance table...");
    await pool.query(`
      CREATE TABLE "Attendance" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "date" DATE NOT NULL DEFAULT CURRENT_DATE,
        "status" "AttendanceStatus" NOT NULL,
        "studentId" TEXT NOT NULL REFERENCES "Student"("id") ON DELETE CASCADE,
        "classroomId" TEXT NOT NULL REFERENCES "Classroom"("id") ON DELETE CASCADE,
        "teacherId" TEXT NOT NULL REFERENCES "Teacher"("id") ON DELETE CASCADE,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL
      );
      CREATE UNIQUE INDEX "attendance_id" ON "Attendance"("studentId", "classroomId", "date");
    `);

    // 4. Create Homework table exactly matching schema.prisma
    console.log("Recreating Homework table...");
    await pool.query(`
      CREATE TABLE "Homework" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "title" TEXT NOT NULL,
        "description" TEXT NOT NULL,
        "dueDate" DATE NOT NULL,
        "status" "HomeworkStatus" NOT NULL DEFAULT 'PENDING',
        "studentId" TEXT NOT NULL REFERENCES "Student"("id") ON DELETE CASCADE,
        "subjectId" TEXT NOT NULL REFERENCES "Subject"("id") ON DELETE CASCADE,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 5. Verify other tables have correct references
    console.log("Updating Student table references if needed...");
    // Just ensuring columns exist
    await pool.query(`
      ALTER TABLE "Student" 
      ADD COLUMN IF NOT EXISTS "teacherId" TEXT REFERENCES "Teacher"("id") ON DELETE SET NULL;
    `);

    console.log("--- FORCE SYNC COMPLETE ---");
  } catch (error) {
    console.error("Critical Sync Error:", error);
    console.log("\n[!] If this failed due to ENUM conflicts or locks, you may need to run this manually in Neon Console.");
  } finally {
    await pool.end();
  }
}

main();
