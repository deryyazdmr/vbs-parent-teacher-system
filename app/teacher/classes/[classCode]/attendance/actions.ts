"use server";

import { revalidatePath } from "next/cache";
import { requireAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import crypto from "crypto";
import {
  assertStudentsInClassroom,
  parseAttendanceDate,
  parseAttendanceRecords,
  type AttendanceRecordInput,
} from "@/lib/attendance-validation";

export async function saveAttendanceAction(
  classCode: string,
  date: string,
  attendanceInput: AttendanceRecordInput[]
) {
  const user = await requireAuth("TEACHER");
  const attendanceDate = parseAttendanceDate(date);
  const attendanceData = parseAttendanceRecords(attendanceInput);

  const teacherResult = await db.query<{ id: string }>(
    `SELECT "id" FROM "Teacher" WHERE "userId" = $1`,
    [user.id]
  );
  const teacher = teacherResult.rows[0] || null;

  if (!teacher) {
    throw new Error("Öğretmen bulunamadı");
  }

  const classroomResult = await db.query<{ id: string }>(
    `SELECT "id" FROM "Classroom" WHERE "code" = $1 AND "teacherId" = $2`,
    [classCode, teacher.id]
  );
  const classroom = classroomResult.rows[0] || null;

  if (!classroom) {
    throw new Error("Sınıf bulunamadı");
  }

  const client = await db.pool.connect();
  try {
    await client.query("BEGIN");
    await assertStudentsInClassroom(
      client,
      classroom.id,
      attendanceData.map((item) => item.studentId)
    );
    await client.query(
      `DELETE FROM "Attendance" WHERE "classroomId" = $1 AND "date" = $2`,
      [classroom.id, attendanceDate]
    );

    for (const item of attendanceData) {
      await client.query(
        `INSERT INTO "Attendance" ("id", "date", "status", "studentId", "classroomId", "teacherId", "createdAt")
         VALUES ($1, $2, $3, $4, $5, $6, NOW())`,
        [crypto.randomUUID(), attendanceDate, item.status, item.studentId, classroom.id, teacher.id]
      );
    }

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }

  revalidatePath(`/teacher/classes/${classCode}/attendance`);
  return { success: true };
}
