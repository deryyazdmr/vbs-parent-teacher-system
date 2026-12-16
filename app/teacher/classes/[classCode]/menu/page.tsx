import { notFound } from "next/navigation";
import { requireAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import { defaultMenuLabels, getClassMenuDays } from "@/lib/services/menu";
import TeacherMenuClient from "./TeacherMenuClient";

type TeacherMenuPageProps = {
  params: Promise<{
    classCode: string;
  }>;
};

type ClassroomRow = {
  id: string;
  name: string;
};

export default async function TeacherMenuPage({ params }: TeacherMenuPageProps) {
  const user = await requireAuth("TEACHER");
  const { classCode } = await params;
  const decodedClassCode = decodeURIComponent(classCode);

  const classroomResult = await db.query<ClassroomRow>(
    `SELECT c."id", c."name"
     FROM "Classroom" c
     JOIN "Teacher" t ON t."id" = c."teacherId"
     WHERE c."code" = $1 AND t."userId" = $2
     LIMIT 1`,
    [decodedClassCode, user.id]
  );

  const classroom = classroomResult.rows[0] ?? null;

  if (!classroom) {
    notFound();
  }

  const menuDays = await getClassMenuDays(classroom.id);

  return (
    <TeacherMenuClient
      classCode={decodedClassCode}
      className={classroom.name.toLocaleUpperCase("tr-TR")}
      initialDays={menuDays}
      defaultLabels={defaultMenuLabels}
    />
  );
}
