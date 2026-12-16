"use server";

import fs from "fs/promises";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAuth } from "@/lib/auth";
import { db } from "@/lib/db";

export async function deleteHomeworkAction(classCode: string, homeworkId: string) {
  const user = await requireAuth("TEACHER");
  const decodedClassCode = decodeURIComponent(classCode);

  const homeworkResult = await db.query<{ id: string; teacherId: string }>(
    `SELECT h."id", h."teacherId"
     FROM "Homework" h
     JOIN "Teacher" t ON t."id" = h."teacherId"
     JOIN "Classroom" c ON c."id" = h."classroomId"
     WHERE h."id" = $1 AND c."code" = $2 AND t."userId" = $3
     LIMIT 1`,
    [homeworkId, decodedClassCode, user.id]
  );

  const homework = homeworkResult.rows[0] || null;
  if (!homework) {
    redirect(`/teacher/classes/${classCode}/homeworks?error=homework-not-found`);
  }

  const attachmentsResult = await db.query<{ filePath: string }>(
    `SELECT "filePath" FROM "HomeworkAttachment" WHERE "homeworkId" = $1`,
    [homeworkId]
  );

  const client = await db.pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(`DELETE FROM "HomeworkActivityLog" WHERE "homeworkId" = $1`, [homeworkId]);
    await client.query(`DELETE FROM "HomeworkAttachment" WHERE "homeworkId" = $1`, [homeworkId]);
    await client.query(`DELETE FROM "HomeworkSubmission" WHERE "homeworkId" = $1`, [homeworkId]);
    await client.query(`DELETE FROM "Homework" WHERE "id" = $1 AND "teacherId" = $2`, [homeworkId, homework.teacherId]);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }

  await Promise.all(
    attachmentsResult.rows.map((attachment) =>
      fs.unlink(attachment.filePath).catch(() => undefined)
    )
  );

  revalidatePath(`/teacher/classes/${classCode}/homeworks`);
  redirect(`/teacher/classes/${classCode}/homeworks?success=homework-deleted`);
}
