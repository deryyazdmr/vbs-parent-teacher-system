"use server";

import crypto from "crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import { createNotification } from "@/lib/services/notifications";
import { saveMessageAttachment } from "@/lib/services/messages/attachments";

type ParentAccessRow = {
  parentUserId: string;
  studentId: string;
};

export async function sendTeacherMessageAction(formData: FormData) {
  const user = await requireAuth("TEACHER");
  const classCode = String(formData.get("classCode") || "").trim();
  const receiverId = String(formData.get("receiverId") || "").trim();
  const content = String(formData.get("content") || "").trim();
  const attachment = formData.get("attachment");
  const hasAttachment = attachment instanceof File && attachment.size > 0;

  if (!classCode || !receiverId || (!content && !hasAttachment)) {
    redirect(`/teacher/classes/${classCode || ""}/messages?error=missing-fields`);
  }

  if (hasAttachment && attachment.size > 10 * 1024 * 1024) {
    redirect(`/teacher/classes/${classCode}/messages?parentUserId=${receiverId}&error=file-too-large`);
  }

  const access = await db.query<ParentAccessRow>(
    `SELECT pu."id" as "parentUserId", s."id" as "studentId"
     FROM "Classroom" c
     JOIN "Teacher" t ON t."id" = c."teacherId"
     JOIN "Student" s ON s."classroomId" = c."id"
     JOIN "_ParentStudents" ps ON ps."B" = s."id"
     JOIN "Parent" p ON p."id" = ps."A"
     JOIN "User" pu ON pu."id" = p."userId"
     WHERE c."code" = $1 AND t."userId" = $2 AND pu."id" = $3
     LIMIT 1`,
    [decodeURIComponent(classCode), user.id, receiverId]
  );

  if (access.rows.length === 0) {
    redirect(`/teacher/classes/${classCode}/messages?error=parent-not-found`);
  }

  const messageId = crypto.randomUUID();
  const messageContent = content || "Dosya gönderildi";

  await db.query(
    `INSERT INTO "Message" ("id", "content", "senderId", "receiverId", "isRead", "createdAt")
     VALUES ($1, $2, $3, $4, false, NOW())`,
    [messageId, messageContent, user.id, receiverId]
  );

  if (hasAttachment) {
    await saveMessageAttachment({
      messageId,
      uploadedByUserId: user.id,
      file: attachment,
    });
  }

  await createNotification({
    recipientUserId: receiverId,
    studentId: access.rows[0].studentId,
    type: "MESSAGE",
    title: "Öğretmenden yeni mesaj",
    body: messageContent,
    href: `/parent/messages?studentId=${access.rows[0].studentId}`,
  });

  revalidatePath(`/teacher/classes/${classCode}/messages`);
  revalidatePath("/parent/messages");
  redirect(`/teacher/classes/${classCode}/messages?parentUserId=${receiverId}`);
}

export async function markTeacherConversationRead(parentUserId: string) {
  const user = await requireAuth("TEACHER");

  await db.query(
    `UPDATE "Message"
     SET "isRead" = true
     WHERE "senderId" = $1 AND "receiverId" = $2`,
    [parentUserId, user.id]
  );

  return { success: true };
}
