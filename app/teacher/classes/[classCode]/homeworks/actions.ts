"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import { createClassParentNotifications } from "@/lib/services/notifications";
import crypto from "crypto";

export async function createHomeworkAction(
  classCode: string,
  subjectId: string,
  title: string,
  description: string,
  dueDate: string
) {
  const user = await requireAuth("TEACHER");

  const classroomResult = await db.query<{ id: string; teacherId: string }>(
    `SELECT c."id", c."teacherId"
     FROM "Classroom" c
     JOIN "Teacher" t ON t."id" = c."teacherId"
     WHERE c."code" = $1 AND t."userId" = $2
     LIMIT 1`,
    [classCode, user.id]
  );
  const classroom = classroomResult.rows[0] || null;

  if (!classroom) {
    throw new Error("Sınıf bulunamadı");
  }

  const subject = await db.query<{ id: string }>(
    `SELECT "id" FROM "Subject" WHERE "id" = $1 AND "classroomId" = $2 AND "teacherId" = $3`,
    [subjectId, classroom.id, classroom.teacherId]
  );
  if (subject.rows.length === 0) {
    throw new Error("Ders bulunamadı");
  }

  // Parse date robustly to avoid timezone shifting
  const [year, month, day] = dueDate.split("-").map(Number);
  const normalizedDueDate = new Date(year, month - 1, day);

  const client = await db.pool.connect();
  try {
    await client.query("BEGIN");
    const homeworkId = crypto.randomUUID();
    await client.query(
      `INSERT INTO "Homework"
         ("id", "title", "description", "dueDate", "classroomId", "subjectId", "teacherId", "publishStatus", "createdAt")
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'PUBLISHED', NOW())`,
      [homeworkId, title, description, normalizedDueDate, classroom.id, subjectId, classroom.teacherId]
    );

    const students = await client.query<{ id: string }>(
      `SELECT "id" FROM "Student" WHERE "classroomId" = $1`,
      [classroom.id]
    );

    for (const student of students.rows) {
      await client.query(
        `INSERT INTO "HomeworkSubmission" ("id", "homeworkId", "studentId", "status", "createdAt", "updatedAt")
         VALUES ($1, $2, $3, 'PENDING', NOW(), NOW())`,
        [crypto.randomUUID(), homeworkId, student.id]
      );
    }

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }

  revalidatePath(`/teacher/classes/${classCode}/homeworks`);
  await createClassParentNotifications(classroom.id, {
    type: "HOMEWORK",
    title: "Yeni ödev yayınlandı",
    body: title,
    getHref: (studentId) => `/parent/homeworks?studentId=${studentId}`,
  });
  return { success: true };
}

export async function updateHomeworkDueDateAction(
  classCode: string,
  homeworkId: string,
  formData: FormData
) {
  const user = await requireAuth("TEACHER");
  const dueDate = String(formData.get("dueDate") || "").trim();
  const returnTo = String(formData.get("returnTo") || `/teacher/classes/${classCode}/homeworks/${homeworkId}`);

  if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
    throw new Error("Geçerli bir teslim tarihi seçin.");
  }

  const decodedClassCode = decodeURIComponent(classCode);
  const [year, month, day] = dueDate.split("-").map(Number);
  const normalizedDueDate = new Date(year, month - 1, day);

  const result = await db.query(
    `UPDATE "Homework" h
     SET "dueDate" = $1
     FROM "Teacher" t, "Classroom" c
     WHERE h."id" = $2
       AND h."teacherId" = t."id"
       AND h."classroomId" = c."id"
       AND t."userId" = $3
       AND c."code" = $4`,
    [normalizedDueDate, homeworkId, user.id, decodedClassCode]
  );

  if (result.rowCount === 0) {
    throw new Error("Ödev bulunamadı veya bu işlem için yetkiniz yok.");
  }

  revalidatePath(`/teacher/classes/${classCode}/homeworks`);
  revalidatePath(`/teacher/classes/${classCode}/homeworks/${homeworkId}`);

  const safeReturnTo = returnTo.startsWith(`/teacher/classes/${classCode}/homeworks/${homeworkId}`)
    ? returnTo
    : `/teacher/classes/${classCode}/homeworks/${homeworkId}`;
  const separator = safeReturnTo.includes("?") ? "&" : "?";

  redirect(`${safeReturnTo}${separator}saved=due-date&savedAt=${Date.now()}`);
}
