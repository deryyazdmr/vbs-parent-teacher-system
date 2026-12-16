import crypto from "crypto";
import { db } from "@/lib/db";

type Queryable = {
  query: (text: string, params?: unknown[]) => Promise<unknown>;
};

type NotificationInput = {
  recipientUserId: string;
  studentId?: string | null;
  type: string;
  title: string;
  body: string;
  href?: string | null;
};

export async function createNotification(
  input: NotificationInput,
  queryable: Queryable = db
) {
  await queryable.query(
    `INSERT INTO "Notification"
       ("id", "recipientUserId", "studentId", "type", "title", "body", "href", "isRead", "createdAt")
     VALUES ($1, $2, $3, $4, $5, $6, $7, false, NOW())`,
    [
      crypto.randomUUID(),
      input.recipientUserId,
      input.studentId ?? null,
      input.type,
      input.title,
      input.body,
      input.href ?? null,
    ]
  );
}

export async function createClassParentNotifications(
  classroomId: string,
  input: Omit<NotificationInput, "recipientUserId" | "studentId"> & {
    getHref?: (studentId: string) => string | null;
    getBody?: (studentName: string) => string;
  },
  queryable: Queryable = db
) {
  const parents = await db.query<{ userId: string; studentId: string; studentName: string }>(
    `SELECT DISTINCT p."userId", s."id" as "studentId", s."name" as "studentName"
     FROM "Student" s
     JOIN "_ParentStudents" ps ON ps."B" = s."id"
     JOIN "Parent" p ON p."id" = ps."A"
     WHERE s."classroomId" = $1`,
    [classroomId]
  );

  for (const parent of parents.rows) {
    await createNotification(
      {
        recipientUserId: parent.userId,
        studentId: parent.studentId,
        ...input,
        body: input.getBody ? input.getBody(parent.studentName) : input.body,
        href: input.getHref ? input.getHref(parent.studentId) : input.href,
      },
      queryable
    );
  }
}
