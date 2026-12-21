"use server";

import crypto from "crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import { toDisplayName } from "@/lib/format";

export async function addStudentAction(formData: FormData) {
  const user = await requireAuth("TEACHER");
  const classCode = String(formData.get("classCode") || "").trim();
  const studentName = toDisplayName(String(formData.get("studentName") || ""));

  if (!classCode || !studentName) {
    redirect(`/teacher/classes/${encodeURIComponent(classCode)}/students?error=missing-student-name`);
  }

  const classroomResult = await db.query<{
    id: string;
    schoolId: string;
    teacherId: string;
  }>(
    `SELECT c."id", c."schoolId", c."teacherId"
     FROM "Classroom" c
     JOIN "Teacher" t ON t."id" = c."teacherId"
     WHERE c."code" = $1 AND t."userId" = $2
     LIMIT 1`,
    [decodeURIComponent(classCode), user.id]
  );
  const classroom = classroomResult.rows[0] || null;

  if (!classroom) {
    redirect(`/teacher/classes/${encodeURIComponent(classCode)}/students?error=class-not-found`);
  }

  await db.query(
    `INSERT INTO "Student" ("id", "name", "schoolId", "classroomId", "teacherId")
     VALUES ($1, $2, $3, $4, $5)`,
    [crypto.randomUUID(), studentName, classroom.schoolId, classroom.id, classroom.teacherId]
  );

  revalidatePath(`/teacher/classes/${encodeURIComponent(classCode)}/students`);
  revalidatePath(`/teacher/classes/${encodeURIComponent(classCode)}`);
  redirect(`/teacher/classes/${encodeURIComponent(classCode)}/students?success=student-added`);
}

export async function deleteStudentAction(formData: FormData) {
  const user = await requireAuth("TEACHER");
  const classCode = String(formData.get("classCode") || "").trim();
  const studentId = String(formData.get("studentId") || "").trim();

  if (!classCode || !studentId) {
    redirect(`/teacher/classes/${encodeURIComponent(classCode)}/students?error=missing-data`);
  }

  const classroomResult = await db.query<{ id: string }>(
    `SELECT c."id"
     FROM "Classroom" c
     JOIN "Teacher" t ON t."id" = c."teacherId"
     WHERE c."code" = $1 AND t."userId" = $2
     LIMIT 1`,
    [decodeURIComponent(classCode), user.id]
  );

  const classroom = classroomResult.rows[0];

  if (!classroom) {
    redirect(`/teacher/classes/${encodeURIComponent(classCode)}/students?error=unauthorized`);
  }

  const studentResult = await db.query<{ id: string }>(
    `SELECT "id"
     FROM "Student"
     WHERE "id" = $1 AND "classroomId" = $2
     LIMIT 1`,
    [studentId, classroom.id]
  );

  if (studentResult.rows.length === 0) {
    redirect(`/teacher/classes/${encodeURIComponent(classCode)}/students?error=student-not-in-class`);
  }

  const client = await db.pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(`DELETE FROM "_ParentStudents" WHERE "B" = $1`, [studentId]);
    await client.query(`DELETE FROM "Attendance" WHERE "studentId" = $1`, [studentId]);
    await client.query(`DELETE FROM "HomeworkSubmission" WHERE "studentId" = $1`, [studentId]);
    await client.query(`DELETE FROM "HomeworkActivityLog" WHERE "studentId" = $1`, [studentId]);
    await client.query(`DELETE FROM "Notification" WHERE "studentId" = $1`, [studentId]);
    await client.query(
      `DELETE FROM "Student" WHERE "id" = $1 AND "classroomId" = $2`,
      [studentId, classroom.id]
    );
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }

  revalidatePath(`/teacher/classes/${encodeURIComponent(classCode)}/students`);
  revalidatePath(`/teacher/classes/${encodeURIComponent(classCode)}`);
  redirect(`/teacher/classes/${encodeURIComponent(classCode)}/students?success=student-deleted`);
}

export async function bulkAddStudentsAction(classCode: string, studentNames: string[]) {
  const user = await requireAuth("TEACHER");

  const classroomResult = await db.query<{
    id: string;
    schoolId: string;
    teacherId: string;
  }>(
    `SELECT c."id", c."schoolId", c."teacherId"
     FROM "Classroom" c
     JOIN "Teacher" t ON t."id" = c."teacherId"
     WHERE c."code" = $1 AND t."userId" = $2
     LIMIT 1`,
    [decodeURIComponent(classCode), user.id]
  );
  const classroom = classroomResult.rows[0] || null;

  if (!classroom) {
    throw new Error("Sınıf bulunamadı.");
  }

  const client = await db.pool.connect();
  try {
    await client.query("BEGIN");

    for (const name of studentNames) {
      const studentName = toDisplayName(name);
      if (!studentName) continue;

      await client.query(
        `INSERT INTO "Student" ("id", "name", "schoolId", "classroomId", "teacherId")
         VALUES ($1, $2, $3, $4, $5)`,
        [crypto.randomUUID(), studentName, classroom.schoolId, classroom.id, classroom.teacherId]
      );
    }

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }

  revalidatePath(`/teacher/classes/${encodeURIComponent(classCode)}/students`);
  revalidatePath(`/teacher/classes/${encodeURIComponent(classCode)}`);
}
