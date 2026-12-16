"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import crypto from "crypto";
import { logout, requireAuth } from "@/lib/auth";
import { createJoinCode, formatClassroomName } from "@/lib/classroom-format";
import { db } from "@/lib/db";

const DEFAULT_SUBJECTS = ["Matematik", "Türkçe", "Fen Bilgisi", "Hayat Bilgisi"];

export async function logoutTeacherAction() {
  await logout();
  redirect("/login");
}

async function createUniqueClassCode(className?: string) {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const code = createJoinCode(crypto.randomBytes, className);
    const existing = await db.query(
      `SELECT "id" FROM "Classroom" WHERE "code" = $1`,
      [code]
    );

    if (existing.rows.length === 0) {
      return code;
    }
  }

  return `SINIF-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
}

async function getTeacherId(userId: string) {
  const teacherResult = await db.query<{ id: string }>(
    `SELECT "id" FROM "Teacher" WHERE "userId" = $1`,
    [userId]
  );

  return teacherResult.rows[0]?.id ?? null;
}

export async function createClassroomAction(formData: FormData) {
  const user = await requireAuth("TEACHER");
  const className = String(formData.get("className") || "").trim();
  const normalizedClassName = formatClassroomName(className);

  if (!className) {
    redirect("/teacher/dashboard?error=missing-class-name");
  }

  const teacherId = await getTeacherId(user.id);

  if (!teacherId) {
    redirect("/teacher/dashboard?error=teacher-not-found");
  }

  const classroomId = crypto.randomUUID();
  const classCode = await createUniqueClassCode(normalizedClassName);

  const client = await db.pool.connect();
  try {
    await client.query("BEGIN");

    await client.query(
      `INSERT INTO "Classroom" ("id", "name", "code", "schoolId", "teacherId")
       VALUES ($1, $2, $3, $4, $5)`,
      [classroomId, normalizedClassName, classCode, user.schoolId, teacherId]
    );

    for (const subjectName of DEFAULT_SUBJECTS) {
      await client.query(
        `INSERT INTO "Subject" ("id", "name", "teacherId", "classroomId")
         VALUES ($1, $2, $3, $4)`,
        [crypto.randomUUID(), subjectName, teacherId, classroomId]
      );
    }

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }

  revalidatePath("/teacher/dashboard");
  redirect("/teacher/dashboard");
}

export async function regenerateClassroomCodeAction(formData: FormData) {
  const user = await requireAuth("TEACHER");
  const classroomCode = String(formData.get("classCode") || "").trim();
  const teacherId = await getTeacherId(user.id);

  if (!teacherId || !classroomCode) {
    redirect("/teacher/dashboard?error=class-not-found");
  }

  const classroomResult = await db.query<{ name: string }>(
    `SELECT "name" FROM "Classroom" WHERE "code" = $1 AND "teacherId" = $2 LIMIT 1`,
    [classroomCode, teacherId]
  );
  const nextCode = await createUniqueClassCode(classroomResult.rows[0]?.name);
  await db.query(
    `UPDATE "Classroom"
     SET "code" = $1
     WHERE "code" = $2 AND "teacherId" = $3`,
    [nextCode, classroomCode, teacherId]
  );

  revalidatePath("/teacher/dashboard");
  redirect("/teacher/dashboard");
}

export async function deleteClassroomAction(formData: FormData) {
  const user = await requireAuth("TEACHER");
  const classroomCode = String(formData.get("classCode") || "").trim();
  const teacherId = await getTeacherId(user.id);

  if (!teacherId || !classroomCode) {
    redirect("/teacher/dashboard?error=class-not-found");
  }

  const classroomResult = await db.query<{ id: string }>(
    `SELECT "id" FROM "Classroom" WHERE "code" = $1 AND "teacherId" = $2 LIMIT 1`,
    [classroomCode, teacherId]
  );
  const classroomId = classroomResult.rows[0]?.id;

  if (!classroomId) {
    redirect("/teacher/dashboard?error=class-not-found");
  }

  const client = await db.pool.connect();
  try {
    await client.query("BEGIN");

    await client.query(
      `DELETE FROM "HomeworkActivityLog"
       WHERE "homeworkId" IN (SELECT "id" FROM "Homework" WHERE "classroomId" = $1)`,
      [classroomId]
    );
    await client.query(
      `DELETE FROM "HomeworkSubmission"
       WHERE "homeworkId" IN (SELECT "id" FROM "Homework" WHERE "classroomId" = $1)`,
      [classroomId]
    );
    await client.query(
      `DELETE FROM "HomeworkAttachment"
       WHERE "homeworkId" IN (SELECT "id" FROM "Homework" WHERE "classroomId" = $1)`,
      [classroomId]
    );
    await client.query(`DELETE FROM "Homework" WHERE "classroomId" = $1`, [classroomId]);
    await client.query(`DELETE FROM "Attendance" WHERE "classroomId" = $1`, [classroomId]);
    await client.query(`DELETE FROM "Announcement" WHERE "classroomId" = $1`, [classroomId]);
    await client.query(`DELETE FROM "MenuEntry" WHERE "classroomId" = $1`, [classroomId]);
    await client.query(`DELETE FROM "Subject" WHERE "classroomId" = $1`, [classroomId]);
    await client.query(
      `UPDATE "Student" SET "classroomId" = NULL, "teacherId" = NULL WHERE "classroomId" = $1`,
      [classroomId]
    );
    await client.query(`DELETE FROM "Classroom" WHERE "id" = $1 AND "teacherId" = $2`, [
      classroomId,
      teacherId,
    ]);

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }

  revalidatePath("/teacher/dashboard");
  redirect("/teacher/dashboard");
}
