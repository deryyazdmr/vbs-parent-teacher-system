import { requireAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import crypto from "crypto";
import NewHomeworkForm from "./NewHomeworkForm";

type NewHomeworkPageProps = {
  params: Promise<{
    classCode: string;
  }>;
};

type ClassroomRow = {
  id: string;
  name: string;
};

type SubjectRow = {
  id: string;
  name: string;
};

const DEFAULT_SUBJECTS = ["Matematik", "Türkçe", "Fen Bilgisi", "Hayat Bilgisi"];

export default async function NewHomeworkPage({ params }: NewHomeworkPageProps) {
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
  const classroom = classroomResult.rows[0] || null;

  if (!classroom) return <div>Sınıf bulunamadı.</div>;

  let subjects = await db.query<SubjectRow>(
    `SELECT "id", "name"
     FROM "Subject"
     WHERE "classroomId" = $1
     ORDER BY "name" ASC`,
    [classroom.id]
  );

  if (subjects.rows.length === 0) {
    const client = await db.pool.connect();
    try {
      await client.query("BEGIN");
      for (const subjectName of DEFAULT_SUBJECTS) {
        await client.query(
          `INSERT INTO "Subject" ("id", "name", "teacherId", "classroomId")
           VALUES ($1, $2, (
             SELECT "id" FROM "Teacher" WHERE "userId" = $3
           ), $4)`,
          [crypto.randomUUID(), subjectName, user.id, classroom.id]
        );
      }
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }

    subjects = await db.query<SubjectRow>(
      `SELECT "id", "name"
       FROM "Subject"
       WHERE "classroomId" = $1
       ORDER BY "name" ASC`,
      [classroom.id]
    );
  }

  return (
    <NewHomeworkForm
      classCode={classCode}
      classroomId={classroom.id}
      classroomName={classroom.name}
      subjects={subjects.rows.map((s) => ({ id: s.id, name: s.name }))}
    />
  );
}
