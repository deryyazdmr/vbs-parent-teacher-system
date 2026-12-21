"use server";

import { requireAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  dateStringToPrismaDate,
  normalizeDateString,
} from "@/lib/dateOnly";
import {
  assertStudentsInClassroom,
  parseAttendanceDate,
  parseAttendanceRecords,
  type AttendanceRecordInput,
  type AttendanceStatus,
} from "@/lib/attendance-validation";
import crypto from "crypto";
import { revalidatePath } from "next/cache";

export async function getClassroomAttendanceData(classroomId: string, dateStr: string) {
  const user = await requireAuth("TEACHER");
  const teacherResult = await db.query(
    `SELECT "id" FROM "Teacher" WHERE "userId" = $1`,
    [user.id]
  );

  const teacher = teacherResult.rows[0] || null;

  if (!teacher) throw new Error("Öğretmen profili bulunamadı.");

  const classroomResult = await db.query(
    `SELECT "id", "name"
     FROM "Classroom"
     WHERE "id" = $1 AND "teacherId" = $2
     LIMIT 1`,
    [classroomId, teacher.id]
  );

  const classroom = classroomResult.rows[0] || null;

  if (!classroom) {
    throw new Error("Sınıf bulunamadı veya bu sınıfa yetkiniz yok.");
  }

  const normalizedDate = normalizeDateString(dateStr);
  const date = dateStringToPrismaDate(normalizedDate);

  const studentsResult = await db.query<{ id: string; name: string }>(
    `SELECT "id", "name"
     FROM "Student"
     WHERE "classroomId" = $1
     ORDER BY "name" ASC`,
    [classroomId]
  );

  const attendanceResult = await db.query<{ studentId: string; status: AttendanceStatus }>(
    `SELECT "studentId", "status"
     FROM "Attendance"
     WHERE "classroomId" = $1 AND "date" = $2`,
    [classroomId, date]
  );

  // Map attendance to student ID for quick lookup
  const attendanceMap: Record<string, AttendanceStatus> = {};
  attendanceResult.rows.forEach((record) => {
    attendanceMap[record.studentId] = record.status;
  });

  return {
    classroomName: classroom.name,
    students: studentsResult.rows.map((s, index) => ({
      id: s.id,
      fullName: s.name,
      studentNumber: index + 1,
      status: attendanceMap[s.id] || null,
    })),
  };
}

export async function saveAttendanceAction(
  classroomId: string,
  dateStr: string,
  recordsInput: AttendanceRecordInput[]
) {
  const user = await requireAuth("TEACHER");
  const date = parseAttendanceDate(dateStr);
  const records = parseAttendanceRecords(recordsInput);

  const teacherResult = await db.query(
    `SELECT "id" FROM "Teacher" WHERE "userId" = $1`,
    [user.id]
  );
  const teacher = teacherResult.rows[0] || null;

  if (!teacher) throw new Error("Öğretmen profili bulunamadı.");

  const classroomResult = await db.query(
    `SELECT "id" FROM "Classroom" WHERE "id" = $1 AND "teacherId" = $2`,
    [classroomId, teacher.id]
  );

  if (classroomResult.rows.length === 0) {
    throw new Error("Sınıf bulunamadı veya bu sınıfa yetkiniz yok.");
  }

  const client = await db.pool.connect();
  try {
    await client.query("BEGIN");
    await assertStudentsInClassroom(
      client,
      classroomId,
      records.map((record) => record.studentId)
    );

    for (const record of records) {
      const updateResult = await client.query(
        `UPDATE "Attendance"
         SET "status" = $1, "teacherId" = $2
         WHERE "studentId" = $3 AND "classroomId" = $4 AND "date" = $5`,
        [record.status, teacher.id, record.studentId, classroomId, date]
      );

      if (updateResult.rowCount === 0) {
        await client.query(
          `INSERT INTO "Attendance" ("id", "date", "status", "studentId", "classroomId", "teacherId", "createdAt")
           VALUES ($1, $2, $3, $4, $5, $6, NOW())`,
          [crypto.randomUUID(), date, record.status, record.studentId, classroomId, teacher.id]
        );
      }
    }

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }

  revalidatePath(`/teacher/attendance/${classroomId}`);
  return { success: true };
}
