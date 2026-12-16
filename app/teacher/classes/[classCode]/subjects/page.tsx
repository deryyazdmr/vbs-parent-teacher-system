import Link from "next/link";
import { requireAuth } from "@/lib/auth";
import { db } from "@/lib/db";

type SubjectsPageProps = {
  params: Promise<{
    classCode: string;
  }>;
};

type ClassroomRow = {
  id: string;
};

type SubjectRow = {
  id: string;
  name: string;
};

export default async function SubjectsPage({ params }: SubjectsPageProps) {
  const user = await requireAuth("TEACHER");
  const { classCode } = await params;
  const decodedClassCode = decodeURIComponent(classCode);

  const classroomResult = await db.query<ClassroomRow>(
    `SELECT c."id"
     FROM "Classroom" c
     JOIN "Teacher" t ON t."id" = c."teacherId"
     WHERE c."code" = $1 AND t."userId" = $2
     LIMIT 1`,
    [decodedClassCode, user.id]
  );
  const classroom = classroomResult.rows[0] || null;

  if (!classroom) return <div>Sınıf bulunamadı.</div>;

  const subjects = await db.query<SubjectRow>(
    `SELECT "id", "name"
     FROM "Subject"
     WHERE "classroomId" = $1
     ORDER BY "name" ASC`,
    [classroom.id]
  );

  return (
    <main className="subjects-page">
      <header className="page-header">
        <Link href={`/teacher/classes/${classCode}`} className="back-link">← Geri</Link>
        <h1 className="page-title">Ders Konuları</h1>
      </header>

      <section className="subject-list">
        {subjects.rows.length === 0 ? (
          <p className="empty-state">Henüz ders konusu eklenmedi.</p>
        ) : (
          subjects.rows.map(subject => (
            <div key={subject.id} className="subject-card">
              <h3>{subject.name}</h3>
            </div>
          ))
        )}
      </section>
    </main>
  );
}
