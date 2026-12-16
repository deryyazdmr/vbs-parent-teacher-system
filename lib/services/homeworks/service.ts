import { requireAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import crypto from "crypto";
import path from "path";
import fs from "fs/promises";
import { ensureDir, generateStoredFileName, getHomeworkAttachmentDir } from "./storage";
import { createClassParentNotifications } from "@/lib/services/notifications";

type HomeworkStatus = "PENDING" | "COMPLETED" | "NOT_COMPLETED";

export async function getTeacherIdOrThrow(userId: string) {
  const teacher = await db.query<{ id: string }>(
    `SELECT "id" FROM "Teacher" WHERE "userId" = $1`,
    [userId]
  );
  if (teacher.rows.length === 0) throw new Error("Öğretmen bulunamadı.");
  return teacher.rows[0].id;
}

async function createActivityLog(params: {
  homeworkId: string;
  studentId?: string | null;
  actionType: string;
  performedByUserId: string;
  oldValue?: unknown;
  newValue?: unknown;
}) {
  await db.query(
    `INSERT INTO "HomeworkActivityLog"
       ("id", "homeworkId", "studentId", "actionType", "oldValue", "newValue", "performedByUserId", "createdAt")
     VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())`,
    [
      crypto.randomUUID(),
      params.homeworkId,
      params.studentId ?? null,
      params.actionType,
      params.oldValue ?? null,
      params.newValue ?? null,
      params.performedByUserId,
    ]
  );
}

async function recalculateStudentSubjectAverage(params: {
  studentId: string;
  subjectId: string;
}) {
  const averageResult = await db.query<{
    average: string | null;
    gradedCount: string;
  }>(
    `SELECT
        ROUND(AVG(REPLACE(BTRIM(hs."grade"), ',', '.')::numeric), 2)::text AS "average",
        COUNT(*)::text AS "gradedCount"
     FROM "HomeworkSubmission" hs
     JOIN "Homework" h ON h."id" = hs."homeworkId"
     WHERE hs."studentId" = $1
       AND h."subjectId" = $2
       AND hs."grade" IS NOT NULL
       AND REPLACE(BTRIM(hs."grade"), ',', '.') ~ '^[0-9]+(\\.[0-9]+)?$'`,
    [params.studentId, params.subjectId]
  );

  const average = averageResult.rows[0]?.average ?? null;
  const gradedCount = Number(averageResult.rows[0]?.gradedCount ?? 0);

  if (!average || gradedCount === 0) {
    await db.query(
      `DELETE FROM "StudentSubjectAverage"
       WHERE "studentId" = $1 AND "subjectId" = $2`,
      [params.studentId, params.subjectId]
    );
    return;
  }

  await db.query(
    `INSERT INTO "StudentSubjectAverage"
       ("id", "studentId", "subjectId", "average", "gradedCount", "updatedAt")
     VALUES ($1, $2, $3, $4, $5, NOW())
     ON CONFLICT ("studentId", "subjectId") DO UPDATE
     SET "average" = EXCLUDED."average",
         "gradedCount" = EXCLUDED."gradedCount",
         "updatedAt" = NOW()`,
    [crypto.randomUUID(), params.studentId, params.subjectId, average, gradedCount]
  );
}

export async function assertTeacherOwnsClassCode(teacherId: string, classCode: string) {
  const classroom = await db.query<{ id: string; name: string; code: string | null }>(
    `SELECT "id", "name", "code"
     FROM "Classroom"
     WHERE "code" = $1 AND "teacherId" = $2
     LIMIT 1`,
    [classCode, teacherId]
  );
  if (classroom.rows.length === 0) throw new Error("Sınıf bulunamadı veya yetkiniz yok.");
  return classroom.rows[0];
}

export async function createHomeworkDraft(input: {
  teacherUserId: string;
  classCode: string;
  subjectId?: string;
  subjectName?: string;
  title: string;
  description: string;
  dueDate: Date;
}) {
  const teacherId = await getTeacherIdOrThrow(input.teacherUserId);
  const classroom = await assertTeacherOwnsClassCode(teacherId, input.classCode);

  let subjectId = input.subjectId;
  const subjectName = input.subjectName?.trim();

  if (subjectId) {
    const subject = await db.query<{ id: string }>(
      `SELECT "id" FROM "Subject"
       WHERE "id" = $1 AND "classroomId" = $2 AND "teacherId" = $3`,
      [subjectId, classroom.id, teacherId]
    );
    if (subject.rows.length === 0) throw new Error("Ders bulunamadı veya yetkiniz yok.");
  } else if (subjectName) {
    const existingSubject = await db.query<{ id: string }>(
      `SELECT "id" FROM "Subject"
       WHERE "classroomId" = $1 AND "teacherId" = $2 AND LOWER("name") = LOWER($3)
       LIMIT 1`,
      [classroom.id, teacherId, subjectName]
    );

    if (existingSubject.rows[0]) {
      subjectId = existingSubject.rows[0].id;
    } else {
      subjectId = crypto.randomUUID();
      await db.query(
        `INSERT INTO "Subject" ("id", "name", "teacherId", "classroomId")
         VALUES ($1, $2, $3, $4)`,
        [subjectId, subjectName, teacherId, classroom.id]
      );
    }
  }

  if (!subjectId) throw new Error("Ders seçmeli veya yeni ders adı girmelisiniz.");

  const homeworkId = crypto.randomUUID();
  const dedupeKey = [
    "homework-draft",
    teacherId,
    classroom.id,
    subjectId,
    input.title.trim(),
    input.description.trim(),
    input.dueDate.toISOString(),
  ].join(":");

  const client = await db.pool.connect();
  let created = false;
  try {
    await client.query("BEGIN");
    await client.query(`SELECT pg_advisory_xact_lock(hashtext($1))`, [dedupeKey]);

    const existing = await client.query<{ id: string }>(
      `SELECT "id"
       FROM "Homework"
       WHERE "teacherId" = $1
         AND "classroomId" = $2
         AND "subjectId" = $3
         AND "title" = $4
         AND "description" = $5
         AND "dueDate" = $6
         AND "publishStatus" = 'DRAFT'
         AND "createdAt" > NOW() - INTERVAL '2 minutes'
       ORDER BY "createdAt" DESC
       LIMIT 1`,
      [teacherId, classroom.id, subjectId, input.title, input.description, input.dueDate]
    );

    if (existing.rows[0]) {
      await client.query("COMMIT");
      return existing.rows[0].id;
    }

    await client.query(
      `INSERT INTO "Homework"
         ("id", "title", "description", "dueDate", "classroomId", "subjectId", "teacherId", "publishStatus", "createdAt")
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'DRAFT', NOW())`,
      [homeworkId, input.title, input.description, input.dueDate, classroom.id, subjectId, teacherId]
    );

    await client.query("COMMIT");
    created = true;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }

  if (created) {
    await createActivityLog({
      homeworkId,
      actionType: "CREATED",
      performedByUserId: input.teacherUserId,
      newValue: {
        title: input.title,
        dueDate: input.dueDate.toISOString(),
        subjectId,
      },
    });
  }

  return homeworkId;
}

export async function publishHomework(params: { teacherUserId: string; homeworkId: string }) {
  const teacherId = await getTeacherIdOrThrow(params.teacherUserId);

  const homework = await db.query<{ id: string; classroomId: string; title: string; publishStatus: string }>(
    `SELECT "id", "classroomId", "title", "publishStatus"
     FROM "Homework"
     WHERE "id" = $1 AND "teacherId" = $2`,
    [params.homeworkId, teacherId]
  );
  if (homework.rows.length === 0) throw new Error("Ödev bulunamadı veya yetkiniz yok.");
  const row = homework.rows[0];

  if (row.publishStatus === "PUBLISHED") {
    return;
  }

  const client = await db.pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(
      `UPDATE "Homework" SET "publishStatus" = 'PUBLISHED', "publishedAt" = NOW() WHERE "id" = $1`,
      [row.id]
    );

    const students = await client.query<{ id: string }>(
      `SELECT "id" FROM "Student" WHERE "classroomId" = $1`,
      [row.classroomId]
    );

    for (const student of students.rows) {
      await client.query(
        `INSERT INTO "HomeworkSubmission"
           ("id", "homeworkId", "studentId", "status", "createdAt", "updatedAt")
         VALUES ($1, $2, $3, 'PENDING', NOW(), NOW())
         ON CONFLICT ("homeworkId", "studentId") DO NOTHING`,
        [crypto.randomUUID(), row.id, student.id]
      );
    }

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }

  await createActivityLog({
    homeworkId: row.id,
    actionType: "PUBLISHED",
    performedByUserId: params.teacherUserId,
  });

  await createClassParentNotifications(row.classroomId, {
    type: "HOMEWORK",
    title: "Yeni ödev yayınlandı",
    body: row.title,
    getHref: (studentId) => `/parent/homeworks?studentId=${studentId}`,
  });
}

export async function addHomeworkAttachment(params: {
  teacherUserId: string;
  homeworkId: string;
  originalName: string;
  mimeType: string;
  fileSize: number;
  bytes: Uint8Array;
}) {
  const teacherId = await getTeacherIdOrThrow(params.teacherUserId);

  const homework = await db.query<{ id: string }>(
    `SELECT "id" FROM "Homework" WHERE "id" = $1 AND "teacherId" = $2`,
    [params.homeworkId, teacherId]
  );
  if (homework.rows.length === 0) throw new Error("Ödev bulunamadı veya yetkiniz yok.");

  const homeworkId = homework.rows[0].id;
  const dir = getHomeworkAttachmentDir(homeworkId);
  await ensureDir(dir);

  const storedName = generateStoredFileName(params.originalName);
  const storedPath = path.join(dir, storedName);
  await fs.writeFile(storedPath, params.bytes);

  const attachmentId = crypto.randomUUID();
  await db.query(
    `INSERT INTO "HomeworkAttachment"
       ("id", "homeworkId", "originalName", "fileName", "mimeType", "fileSize", "storageProvider", "filePath", "uploadedByUserId", "createdAt")
     VALUES ($1, $2, $3, $4, $5, $6, 'LOCAL', $7, $8, NOW())`,
    [attachmentId, homeworkId, params.originalName, storedName, params.mimeType, params.fileSize, storedPath, params.teacherUserId]
  );

  await createActivityLog({
    homeworkId,
    actionType: "ATTACHMENT_ADDED",
    performedByUserId: params.teacherUserId,
    newValue: {
      attachmentId,
      originalName: params.originalName,
      mimeType: params.mimeType,
      fileSize: params.fileSize,
    },
  });

  return attachmentId;
}

export async function removeHomeworkAttachment(params: {
  teacherUserId: string;
  homeworkId: string;
  attachmentId: string;
}) {
  const teacherId = await getTeacherIdOrThrow(params.teacherUserId);

  const attachmentResult = await db.query<{
    id: string;
    filePath: string;
    originalName: string;
    mimeType: string;
    fileSize: number;
  }>(
    `SELECT a."id", a."filePath", a."originalName", a."mimeType", a."fileSize"
     FROM "HomeworkAttachment" a
     JOIN "Homework" h ON h."id" = a."homeworkId"
     WHERE a."id" = $1 AND a."homeworkId" = $2 AND h."teacherId" = $3`,
    [params.attachmentId, params.homeworkId, teacherId]
  );

  const attachment = attachmentResult.rows[0] || null;
  if (!attachment) throw new Error("Dosya bulunamadı veya yetkiniz yok.");

  await db.query(`DELETE FROM "HomeworkAttachment" WHERE "id" = $1`, [attachment.id]);

  // best-effort file delete
  await fs.unlink(attachment.filePath).catch(() => undefined);

  await createActivityLog({
    homeworkId: params.homeworkId,
    actionType: "ATTACHMENT_REMOVED",
    performedByUserId: params.teacherUserId,
    oldValue: {
      attachmentId: attachment.id,
      originalName: attachment.originalName,
      mimeType: attachment.mimeType,
      fileSize: attachment.fileSize,
    },
  });
}

export async function getAttachmentForDownload(params: { userId: string; attachmentId: string }) {
  const userResult = await db.query<{ id: string; role: "TEACHER" | "PARENT" | "ADMIN" }>(
    `SELECT "id", "role" FROM "User" WHERE "id" = $1`,
    [params.userId]
  );
  const user = userResult.rows[0] || null;
  if (!user) throw new Error("Kullanıcı bulunamadı.");

  const attachmentResult = await db.query<{
    id: string;
    homeworkId: string;
    filePath: string;
    originalName: string;
    mimeType: string;
    teacherId: string;
  }>(
    `SELECT a."id", a."homeworkId", a."filePath", a."originalName", a."mimeType", h."teacherId"
     FROM "HomeworkAttachment" a
     JOIN "Homework" h ON h."id" = a."homeworkId"
     WHERE a."id" = $1`,
    [params.attachmentId]
  );
  const attachment = attachmentResult.rows[0] || null;
  if (!attachment) throw new Error("Dosya bulunamadı.");

  if (user.role === "TEACHER") {
    const teacherId = await getTeacherIdOrThrow(user.id);
    if (attachment.teacherId !== teacherId) throw new Error("Yetkisiz erişim.");
  } else if (user.role === "PARENT") {
    const allowed = await db.query<{ id: string }>(
      `SELECT hs."id"
       FROM "HomeworkSubmission" hs
       JOIN "_ParentStudents" ps ON ps."B" = hs."studentId"
       JOIN "Parent" p ON p."id" = ps."A"
       WHERE p."userId" = $1 AND hs."homeworkId" = $2
       LIMIT 1`,
      [user.id, attachment.homeworkId]
    );
    if (allowed.rows.length === 0) throw new Error("Yetkisiz erişim.");
  } else {
    throw new Error("Yetkisiz erişim.");
  }

  return {
    filePath: attachment.filePath,
    originalName: attachment.originalName,
    mimeType: attachment.mimeType,
  };
}

export async function updateSubmissionEvaluation(params: {
  teacherUserId: string;
  submissionId: string;
  status?: HomeworkStatus;
  grade?: string | null;
  feedback?: string | null;
}) {
  const teacherId = await getTeacherIdOrThrow(params.teacherUserId);

  const existingResult = await db.query<{
    id: string;
    homeworkId: string;
    studentId: string;
    status: HomeworkStatus;
    grade: string | null;
    feedback: string | null;
    teacherId: string;
    subjectId: string;
  }>(
    `SELECT hs."id", hs."homeworkId", hs."studentId", hs."status", hs."grade", hs."feedback", h."teacherId", h."subjectId"
     FROM "HomeworkSubmission" hs
     JOIN "Homework" h ON h."id" = hs."homeworkId"
     WHERE hs."id" = $1`,
    [params.submissionId]
  );

  const existing = existingResult.rows[0] || null;
  if (!existing) throw new Error("Teslim kaydı bulunamadı.");
  if (existing.teacherId !== teacherId) throw new Error("Bu işlem için yetkiniz yok.");

  const nextStatus = params.status ?? existing.status;
  const shouldUpdateSubmittedAt = typeof params.status !== "undefined";
  const nextSubmittedAt = typeof params.status === "undefined"
    ? undefined
    : params.status === "COMPLETED"
      ? new Date()
      : null;
  const nextGrade =
    typeof params.grade === "undefined"
      ? existing.grade
      : params.grade?.trim()
        ? params.grade.trim()
        : null;
  const nextFeedback =
    typeof params.feedback === "undefined"
      ? existing.feedback
      : params.feedback?.trim()
        ? params.feedback.trim()
        : null;

  const updatedResult = await db.query<{
    id: string;
    status: HomeworkStatus;
    grade: string | null;
    feedback: string | null;
    evaluatedAt: Date | null;
  }>(
    `UPDATE "HomeworkSubmission"
     SET "status" = $1,
         "submittedAt" = CASE WHEN $2 THEN $3 ELSE "submittedAt" END,
         "grade" = $4,
         "feedback" = $5,
         "evaluatedByUserId" = $6,
         "evaluatedAt" = NOW(),
         "updatedAt" = NOW()
     WHERE "id" = $7
     RETURNING "id", "status", "grade", "feedback", "evaluatedAt"`,
    [
      nextStatus,
      shouldUpdateSubmittedAt,
      nextSubmittedAt ?? null,
      nextGrade,
      nextFeedback,
      params.teacherUserId,
      existing.id,
    ]
  );

  const updated = updatedResult.rows[0];

  await createActivityLog({
    homeworkId: existing.homeworkId,
    studentId: existing.studentId,
    actionType: typeof params.grade !== "undefined" ? "GRADED" : "STATUS_CHANGED",
    performedByUserId: params.teacherUserId,
    oldValue: {
      status: existing.status,
      grade: existing.grade,
      feedback: existing.feedback,
    },
    newValue: {
      status: updated.status,
      grade: updated.grade,
      feedback: updated.feedback,
    },
  });

  if (typeof params.grade !== "undefined") {
    await recalculateStudentSubjectAverage({
      studentId: existing.studentId,
      subjectId: existing.subjectId,
    });
  }

  return updated;
}

export async function requireTeacherUser() {
  return requireAuth("TEACHER");
}

export async function requireParentUser() {
  return requireAuth("PARENT");
}

