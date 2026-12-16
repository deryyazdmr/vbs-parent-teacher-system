"use server";

import { requireAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import crypto from "crypto";
import { redirect } from "next/navigation";

type HomeworkStatus = "PENDING" | "COMPLETED" | "NOT_COMPLETED";

export async function createHomeworkAction(formData: FormData) {
  const user = await requireAuth("TEACHER");
  
  const title = formData.get("title") as string;
  const description = formData.get("description") as string;
  const dueDateStr = formData.get("dueDate") as string;
  const subjectId = formData.get("subjectId") as string;
  const classroomId = formData.get("classroomId") as string;
  const classCode = formData.get("classCode") as string;

  if (!title || !description || !dueDateStr || !subjectId || !classroomId) {
    throw new Error("Tüm alanları doldurun.");
  }

  const teacherResult = await db.query<{ id: string }>(
    `SELECT "id" FROM "Teacher" WHERE "userId" = $1`,
    [user.id]
  );
  const teacher = teacherResult.rows[0] || null;

  if (!teacher) throw new Error("Öğretmen bulunamadı.");

  // Access control: classroom + subject must belong to this teacher
  const [classroomResult, subjectResult] = await Promise.all([
    db.query<{ id: string }>(
      `SELECT "id" FROM "Classroom" WHERE "id" = $1 AND "teacherId" = $2`,
      [classroomId, teacher.id]
    ),
    db.query<{ id: string }>(
      `SELECT "id" FROM "Subject" WHERE "id" = $1 AND "classroomId" = $2 AND "teacherId" = $3`,
      [subjectId, classroomId, teacher.id]
    ),
  ]);
  const classroom = classroomResult.rows[0] || null;
  const subject = subjectResult.rows[0] || null;

  if (!classroom) throw new Error("Sınıf bulunamadı veya yetkiniz yok.");
  if (!subject) throw new Error("Ders bulunamadı veya yetkiniz yok.");

  const client = await db.pool.connect();
  try {
    await client.query("BEGIN");

    const homeworkId = crypto.randomUUID();
    await client.query(
      `INSERT INTO "Homework"
         ("id", "title", "description", "dueDate", "subjectId", "classroomId", "teacherId", "createdAt")
       VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())`,
      [homeworkId, title, description, new Date(dueDateStr), subjectId, classroomId, teacher.id]
    );

    const students = await client.query<{ id: string }>(
      `SELECT "id" FROM "Student" WHERE "classroomId" = $1`,
      [classroomId]
    );

    for (const student of students.rows) {
      await client.query(
        `INSERT INTO "HomeworkSubmission" ("id", "homeworkId", "studentId", "status", "createdAt", "updatedAt")
         VALUES ($1, $2, $3, 'PENDING', NOW(), NOW())
         ON CONFLICT ("homeworkId", "studentId") DO NOTHING`,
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

  redirect(`/teacher/classes/${classCode}/homeworks`);
}

export async function updateSubmissionAction(
  submissionId: string, 
  status: HomeworkStatus, 
  grade?: string, 
  feedback?: string
) {
  const user = await requireAuth("TEACHER");

  const teacherResult = await db.query<{ id: string }>(
    `SELECT "id" FROM "Teacher" WHERE "userId" = $1`,
    [user.id]
  );
  const teacher = teacherResult.rows[0] || null;

  if (!teacher) throw new Error("Öğretmen bulunamadı.");

  const submissionResult = await db.query<{ teacherId: string }>(
    `SELECT h."teacherId"
     FROM "HomeworkSubmission" hs
     JOIN "Homework" h ON h."id" = hs."homeworkId"
     WHERE hs."id" = $1`,
    [submissionId]
  );
  const submission = submissionResult.rows[0] || null;

  if (!submission) throw new Error("Teslim kaydı bulunamadı.");
  if (submission.teacherId !== teacher.id) {
    throw new Error("Bu işlem için yetkiniz yok.");
  }

  await db.query(
    `UPDATE "HomeworkSubmission"
     SET "status" = $1,
         "grade" = $2,
         "feedback" = $3,
         "submittedAt" = $4,
         "updatedAt" = NOW()
     WHERE "id" = $5`,
    [
      status,
      grade?.trim() ? grade.trim() : null,
      feedback?.trim() ? feedback.trim() : null,
      status === "COMPLETED" ? new Date() : null,
      submissionId,
    ]
  );
}
