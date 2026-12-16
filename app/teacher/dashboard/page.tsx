import { requireAuth } from "@/lib/auth";
import { getBaseUrl } from "@/lib/base-url";
import { formatClassroomName } from "@/lib/classroom-format";
import { db } from "@/lib/db";
import TeacherDashboardClient from "./TeacherDashboardClient";

type ClassroomRow = {
  name: string;
  code: string | null;
};

export default async function TeacherDashboard() {
  const user = await requireAuth("TEACHER");
  const baseUrl = await getBaseUrl();

  const teacherResult = await db.query(
    `SELECT "id" FROM "Teacher" WHERE "userId" = $1`,
    [user.id]
  );

  const teacher = teacherResult.rows[0] || null;

  let classrooms: { name: string; code: string }[] = [];

  if (teacher) {
    const classroomResult = await db.query<ClassroomRow>(
      `SELECT "name", "code" FROM "Classroom"
       WHERE "teacherId" = $1 AND "code" IS NOT NULL
       ORDER BY "name" ASC`,
      [teacher.id]
    );

    classrooms = classroomResult.rows.map((row: ClassroomRow) => ({
      name: formatClassroomName(row.name),
      code: row.code ?? "",
    }));
  }

  return <TeacherDashboardClient classrooms={classrooms} baseUrl={baseUrl} />;
}
