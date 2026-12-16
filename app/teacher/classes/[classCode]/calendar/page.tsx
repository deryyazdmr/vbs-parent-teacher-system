import { notFound } from "next/navigation";
import { requireAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import TeacherCalendarClient from "./TeacherCalendarClient";

type TeacherCalendarPageProps = {
  params: Promise<{
    classCode: string;
  }>;
};

export default async function TeacherCalendarPage({
  params,
}: TeacherCalendarPageProps) {
  const user = await requireAuth("TEACHER");
  const { classCode } = await params;
  const decodedClassCode = decodeURIComponent(classCode);
  const classroom = await db.query<{ name: string }>(
    `SELECT c."name"
     FROM "Classroom" c
     JOIN "Teacher" t ON t."id" = c."teacherId"
     WHERE c."code" = $1 AND t."userId" = $2
     LIMIT 1`,
    [decodedClassCode, user.id]
  );

  const className = classroom.rows[0]?.name;

  if (!className) {
    notFound();
  }

  return (
    <TeacherCalendarClient
      classCode={decodedClassCode}
      className={className.toLocaleUpperCase("tr-TR")}
    />
  );
}
