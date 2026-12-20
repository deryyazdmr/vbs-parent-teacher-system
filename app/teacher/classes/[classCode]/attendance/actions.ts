"use server";

import { revalidatePath } from "next/cache";
import { requireAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import crypto from "crypto";
import {
  dateStringToPrismaDate,
  normalizeDateString,
} from "@/lib/dateOnly";

type AttendanceStatus = "PRESENT" | "ABSENT" | "LATE";

export async function saveAttendanceAction(
  classCode: string,
  date: string,
  attendanceData: { studentId: string; status: AttendanceStatus }[]
) {
  const user = await requireAuth("TEACHER");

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
  if (attendanceData.length === 0) {
    throw new Error("Kaydedilecek yoklama kaydı yok.");
  }

  const normalizedDate = normalizeDateString(date);
  const attendanceDate = dateStringToPrismaDate(normalizedDate);

  const client = await db.pool.connect();
  try {
    await client.query("BEGIN");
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
