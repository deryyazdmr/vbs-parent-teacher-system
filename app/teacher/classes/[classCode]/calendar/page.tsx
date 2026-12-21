import { notFound } from "next/navigation";
import { requireAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import TeacherCalendarClient from "./TeacherCalendarClient";

type TeacherCalendarPageProps = {
  params: Promise<{
    classCode: string;
  }>;
};

type HomeworkCalendarRow = {
  id: string;
  title: string;
  description: string;
  dueDate: Date;
  subjectName: string;
};

function toDateKey(date: Date) {
  const value = new Date(date);
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export default async function TeacherCalendarPage({
  params,
}: TeacherCalendarPageProps) {
  const user = await requireAuth("TEACHER");
  const { classCode } = await params;
  const decodedClassCode = decodeURIComponent(classCode);
  const classroom = await db.query<{ id: string; name: string }>(
    `SELECT c."id", c."name"
     FROM "Classroom" c
     JOIN "Teacher" t ON t."id" = c."teacherId"
     WHERE c."code" = $1 AND t."userId" = $2
     LIMIT 1`,
    [decodedClassCode, user.id]
  );

  const currentClassroom = classroom.rows[0];

  if (!currentClassroom) {
    notFound();
  }

  const homeworks = await db.query<HomeworkCalendarRow>(
    `SELECT h."id", h."title", h."description", h."dueDate",
            s."name" as "subjectName"
     FROM "Homework" h
     JOIN "Subject" s ON s."id" = h."subjectId"
     WHERE h."classroomId" = $1
       AND h."publishStatus" = 'PUBLISHED'
     ORDER BY h."dueDate" ASC, h."createdAt" ASC`,
    [currentClassroom.id]
  );

  const now = new Date();
  const initialMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const events = homeworks.rows.map((homework) => ({
    id: homework.id,
    title: homework.title,
    description: homework.description,
    date: toDateKey(homework.dueDate),
    subjectName: homework.subjectName,
  }));

  return (
    <TeacherCalendarClient
      classCode={decodedClassCode}
      className={currentClassroom.name.toLocaleUpperCase("tr-TR")}
      events={events}
      initialMonth={initialMonth}
    />
  );
}
