import { db } from "@/lib/db";
import { toDisplayName } from "@/lib/format";

export type ParentStudentSummary = {
  id: string;
  name: string;
  classroomId: string | null;
  classroomName: string | null;
  teacherId: string | null;
  teacherUserId: string | null;
  teacherName: string | null;
};

export async function getParentStudents(userId: string) {
  const result = await db.query<ParentStudentSummary>(
    `SELECT s."id", s."name", s."classroomId", c."name" as "classroomName",
            s."teacherId", tu."id" as "teacherUserId", tu."name" as "teacherName"
     FROM "Parent" p
     JOIN "_ParentStudents" ps ON ps."A" = p."id"
     JOIN "Student" s ON s."id" = ps."B"
     LEFT JOIN "Classroom" c ON c."id" = s."classroomId"
     LEFT JOIN "Teacher" t ON t."id" = s."teacherId"
     LEFT JOIN "User" tu ON tu."id" = t."userId"
     WHERE p."userId" = $1
     ORDER BY s."name" ASC`,
    [userId]
  );

  return result.rows.map((student) => ({
    ...student,
    name: toDisplayName(student.name),
    teacherName: student.teacherName ? toDisplayName(student.teacherName) : null,
  }));
}

export async function getParentStudentById(userId: string, studentId: string) {
  const students = await getParentStudents(userId);
  return students.find((student) => student.id === studentId) ?? null;
}
