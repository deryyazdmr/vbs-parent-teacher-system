import Link from "next/link";
import { Suspense } from "react";
import { ChevronLeft } from "lucide-react";
import { requireAuth } from "@/lib/auth";
import { formatCompactClassroomName } from "@/lib/classroom-format";
import { db } from "@/lib/db";
import { toDisplayName } from "@/lib/format";
import SuccessBanner from "@/components/SuccessBanner";
import DeleteStudentButton from "./DeleteStudentButton";

type TeacherStudentsPageProps = {
  params: Promise<{
    classCode: string;
  }>;
};

type ClassroomRow = {
  id: string;
  name: string;
};

type StudentRow = {
  id: string;
  name: string;
  parentName: string | null;
};

export default async function TeacherStudentsPage({
  params,
}: TeacherStudentsPageProps) {
  const { classCode } = await params;
  const decodedClassCode = decodeURIComponent(classCode);
  const classPath = `/teacher/classes/${classCode}`;

  const user = await requireAuth("TEACHER");

  // Fetch classroom and its students from database
  const classroomResult = await db.query<ClassroomRow>(
    `SELECT c."id", c."name"
     FROM "Classroom" c
     JOIN "Teacher" t ON t."id" = c."teacherId"
     WHERE c."code" = $1 AND t."userId" = $2
     LIMIT 1`,
    [decodedClassCode, user.id]
  );
  const classroom = classroomResult.rows[0] || null;

  if (!classroom) {
    return (
      <main className="teacher-home-page">
        <section className="teacher-section">
          <h1>Sınıf Bulunamadı</h1>
          <Link href="/teacher/dashboard">Panele Dön</Link>
        </section>
      </main>
    );
  }
  const compactClassName = formatCompactClassroomName(classroom.name);

  const students = await db.query<StudentRow>(
    `SELECT s."id", s."name", u."name" as "parentName"
     FROM "Student" s
     LEFT JOIN "_ParentStudents" ps ON ps."B" = s."id"
     LEFT JOIN "Parent" p ON p."id" = ps."A"
     LEFT JOIN "User" u ON u."id" = p."userId"
     WHERE s."classroomId" = $1
     ORDER BY s."name" ASC`,
    [classroom.id]
  );

  return (
    <main className="teacher-home-page">
      <section className="teacher-home-hero">
        <div className="teacher-hero-top teacher-titlebar">
          <Link href={classPath} className="teacher-back-link" aria-label="Geri">
            <ChevronLeft size={26} />
          </Link>
          <div>
            <h1>Öğrenciler</h1>
            <p>{compactClassName}</p>
          </div>
        </div>
      </section>

      <section className="teacher-section">
        <div className="teacher-page-header">
          <h1>Öğrenci Listesi</h1>
        </div>

        <div className="teacher-activity-list">
          {students.rows.length === 0 ? (
            <p className="empty-msg">Bu sınıfta kayıtlı öğrenci bulunmuyor.</p>
          ) : (
            students.rows.map((student) => (
              <div key={student.id} className="teacher-activity-item">
                <div>
                  <strong>{toDisplayName(student.name)}</strong>
                  <p>ID: {student.id.slice(0, 8)}</p>
                  <span>
                    Veli: {student.parentName ? toDisplayName(student.parentName) : "Veli Atanmadı"}
                  </span>
                </div>
                <DeleteStudentButton
                  studentId={student.id}
                  studentName={toDisplayName(student.name)}
                  classCode={decodedClassCode}
                />
              </div>
            ))
          )}
        </div>
      </section>

      <Suspense fallback={null}>
        <SuccessBanner />
      </Suspense>
    </main>
  );
}
