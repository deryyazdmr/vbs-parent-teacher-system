"use server";

import crypto from "crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import { createClassParentNotifications } from "@/lib/services/notifications";

type TeacherClassRow = {
  classroomId: string;
  teacherId: string;
};

async function getTeacherClass(classCode: string, userId: string) {
  const result = await db.query<TeacherClassRow>(
    `SELECT c."id" as "classroomId", t."id" as "teacherId"
     FROM "Classroom" c
     JOIN "Teacher" t ON t."id" = c."teacherId"
     WHERE c."code" = $1 AND t."userId" = $2
     LIMIT 1`,
    [decodeURIComponent(classCode), userId]
  );

  return result.rows[0] ?? null;
}

export async function createAnnouncementAction(formData: FormData) {
  const user = await requireAuth("TEACHER");
  const classCode = String(formData.get("classCode") || "").trim();
  const title = String(formData.get("title") || "").trim();
  const content = String(formData.get("content") || "").trim();

  if (!classCode || !title || !content) {
    redirect(`/teacher/classes/${classCode}/announcements?error=missing-fields`);
  }

  const classroom = await getTeacherClass(classCode, user.id);

  if (!classroom) {
    redirect(`/teacher/classes/${classCode}/announcements?error=class-not-found`);
  }

  await db.query(
    `INSERT INTO "Announcement"
       ("id", "title", "content", "classroomId", "teacherId", "isPublished", "createdAt", "updatedAt")
     VALUES ($1, $2, $3, $4, $5, true, NOW(), NOW())`,
    [crypto.randomUUID(), title, content, classroom.classroomId, classroom.teacherId]
  );

  await createClassParentNotifications(classroom.classroomId, {
    type: "ANNOUNCEMENT",
    title: "Yeni duyuru",
    body: title,
    getHref: (studentId) => `/parent/announcements?studentId=${studentId}`,
  });

  revalidatePath(`/teacher/classes/${classCode}/announcements`);
  revalidatePath("/parent/announcements");
  redirect(`/teacher/classes/${classCode}/announcements`);
}

export async function deleteAnnouncementAction(formData: FormData) {
  const user = await requireAuth("TEACHER");
  const classCode = String(formData.get("classCode") || "").trim();
  const announcementId = String(formData.get("announcementId") || "").trim();

  if (!classCode || !announcementId) {
    redirect(`/teacher/classes/${classCode}/announcements?error=missing-fields`);
  }

  const classroom = await getTeacherClass(classCode, user.id);

  if (!classroom) {
    redirect(`/teacher/classes/${classCode}/announcements?error=class-not-found`);
  }

  await db.query(
    `DELETE FROM "Announcement"
     WHERE "id" = $1 AND "classroomId" = $2 AND "teacherId" = $3`,
    [announcementId, classroom.classroomId, classroom.teacherId]
  );

  revalidatePath(`/teacher/classes/${classCode}/announcements`);
  revalidatePath("/parent/announcements");
  redirect(`/teacher/classes/${classCode}/announcements`);
}

export async function updateAnnouncementAction(formData: FormData) {
  const user = await requireAuth("TEACHER");
  const classCode = String(formData.get("classCode") || "").trim();
  const announcementId = String(formData.get("announcementId") || "").trim();
  const title = String(formData.get("title") || "").trim();
  const content = String(formData.get("content") || "").trim();

  if (!classCode || !announcementId || !title || !content) {
    redirect(`/teacher/classes/${classCode}/announcements?error=missing-fields`);
  }

  const classroom = await getTeacherClass(classCode, user.id);

  if (!classroom) {
    redirect(`/teacher/classes/${classCode}/announcements?error=class-not-found`);
  }

  await db.query(
    `UPDATE "Announcement"
     SET "title" = $1, "content" = $2, "updatedAt" = NOW()
     WHERE "id" = $3 AND "classroomId" = $4 AND "teacherId" = $5`,
    [title, content, announcementId, classroom.classroomId, classroom.teacherId]
  );

  revalidatePath(`/teacher/classes/${classCode}/announcements`);
  revalidatePath("/parent/announcements");
  redirect(`/teacher/classes/${classCode}/announcements`);
}
