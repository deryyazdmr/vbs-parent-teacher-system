"use server";

import crypto from "crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import { getParentStudentById } from "@/lib/services/parents/students";
import { createNotification } from "@/lib/services/notifications";
import { saveMessageAttachment } from "@/lib/services/messages/attachments";
import { getTeacherMessageSettings, isMessagingAllowedBySettings } from "@/lib/services/message-settings";

export async function sendParentMessageAction(formData: FormData) {
  const user = await requireAuth("PARENT");
  const studentId = String(formData.get("studentId") || "");
  const content = String(formData.get("content") || "").trim();
  const attachment = formData.get("attachment");
  const hasAttachment = attachment instanceof File && attachment.size > 0;

  if (!studentId || (!content && !hasAttachment)) {
    redirect("/parent/messages?error=missing-fields");
  }

  if (hasAttachment && attachment.size > 10 * 1024 * 1024) {
    redirect(`/parent/messages?studentId=${studentId}&error=file-too-large`);
  }

  const student = await getParentStudentById(user.id, studentId);

  if (!student || !student.teacherUserId) {
    redirect("/parent/messages?error=teacher-not-found");
  }

  const settings = await getTeacherMessageSettings(student.teacherUserId);
  if (!isMessagingAllowedBySettings(settings)) {
    redirect(`/parent/messages?studentId=${studentId}&error=outside-hours`);
  }

  const messageId = crypto.randomUUID();
  const messageContent = content || "Dosya gönderildi";

  await db.query(
    `INSERT INTO "Message" ("id", "content", "senderId", "receiverId", "isRead", "createdAt")
     VALUES ($1, $2, $3, $4, false, NOW())`,
    [messageId, messageContent, user.id, student.teacherUserId]
  );

  if (hasAttachment) {
    await saveMessageAttachment({
      messageId,
      uploadedByUserId: user.id,
      file: attachment,
    });
  }

  await createNotification({
    recipientUserId: student.teacherUserId,
    type: "MESSAGE",
    title: "Veliden yeni mesaj",
    body: `${student.name}: ${messageContent}`,
    href: "/teacher/dashboard",
  });

  revalidatePath("/parent/messages");
  redirect(`/parent/messages?studentId=${studentId}`);
}
