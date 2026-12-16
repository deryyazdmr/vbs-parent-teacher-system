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
    console.log("--- STARTING HARD DATABASE RESET ---");
    
    // 1. Drop Inconsistent Tables and Enums
    console.log("Dropping tables (Homework, Attendance)...");
    await pool.query('DROP TABLE IF EXISTS "Homework" CASCADE');
    await pool.query('DROP TABLE IF EXISTS "Attendance" CASCADE');
    
    console.log("Dropping potential phantom enums...");
    await pool.query('DROP TYPE IF EXISTS "HomeworkStatus" CASCADE');
    await pool.query('DROP TYPE IF EXISTS "AttendanceStatus" CASCADE');
    await pool.query('DROP TYPE IF EXISTS "HomeworkPublishStatus" CASCADE'); // Found in previous inspection

    // 2. Create Enums exactly as per schema.prisma
    console.log("Creating Enums...");
    await pool.query(`CREATE TYPE "HomeworkStatus" AS ENUM ('PENDING', 'COMPLETED')`);
    await pool.query(`CREATE TYPE "AttendanceStatus" AS ENUM ('PRESENT', 'ABSENT', 'LATE')`);

    // 3. Create Homework Table
    console.log("Creating Homework table...");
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
      )
    `);

    // 4. Create Attendance Table
    console.log("Creating Attendance table...");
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
      )
    `);
    
    console.log("Adding Attendance unique constraint...");
    await pool.query(`CREATE UNIQUE INDEX "attendance_id" ON "Attendance"("studentId", "classroomId", "date")`);

    console.log("--- HARD RESET COMPLETE ---");
  } catch (error) {
    console.error("CRITICAL RESET ERROR:", error);
  } finally {
    await pool.end();
  }
}

main();
