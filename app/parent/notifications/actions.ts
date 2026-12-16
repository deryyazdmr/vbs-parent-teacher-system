"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAuth } from "@/lib/auth";
import { db } from "@/lib/db";

export async function markNotificationReadAction(formData: FormData) {
  const user = await requireAuth("PARENT");
  const notificationId = String(formData.get("notificationId") || "").trim();
  const href = String(formData.get("href") || "/parent/notifications");

  if (!notificationId) {
    redirect("/parent/notifications");
  }

  await db.query(
    `UPDATE "Notification"
     SET "isRead" = true
     WHERE "id" = $1 AND "recipientUserId" = $2`,
    [notificationId, user.id]
  );

  revalidatePath("/parent/notifications");
  redirect(href.startsWith("/parent/") ? href : "/parent/notifications");
}

export async function markAllNotificationsReadAction(formData?: FormData) {
  const user = await requireAuth("PARENT");
  const studentId = formData ? String(formData.get("studentId") || "").trim() : "";

  await db.query(
    `UPDATE "Notification"
     SET "isRead" = true
     WHERE "recipientUserId" = $1
       AND "isRead" = false
       AND ($2::text = '' OR "studentId" = $2)`,
    [user.id, studentId]
  );

  revalidatePath("/parent/notifications");
  redirect(studentId ? `/parent/notifications?studentId=${studentId}` : "/parent/notifications");
}
