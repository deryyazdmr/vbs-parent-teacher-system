import { requireAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import Link from "next/link";
import { ChevronRight, Users, CheckSquare } from "lucide-react";
import TeacherBottomNav from "@/components/TeacherBottomNav";

type ClassroomRow = {
  id: string;
  name: string;
};

export default async function AttendanceClassSelectorPage() {
  const user = await requireAuth("TEACHER");

  const teacherResult = await db.query<{ id: string }>(
    `SELECT "id" FROM "Teacher" WHERE "userId" = $1`,
    [user.id]
  );
  const teacher = teacherResult.rows[0] || null;

  if (!teacher) {
    return <div>Öğretmen profili bulunamadı.</div>;
  }

  const classrooms = await db.query<ClassroomRow>(
    `SELECT "id", "name"
     FROM "Classroom"
     WHERE "teacherId" = $1
     ORDER BY "name" ASC`,
    [teacher.id]
  );

  return (
    <div className="selector-page">
      <header className="selector-header">
        <h1>Yoklama</h1>
        <p>Hangi sınıfın yoklamasını almak istersiniz?</p>
      </header>

      <main className="selector-main">
        <div className="class-list">
          {classrooms.rows.length === 0 ? (
            <div className="empty-state">
              <Users size={48} />
              <p>Henüz bir sınıfınız bulunmuyor.</p>
              <Link href="/teacher/dashboard" className="primary-button" style={{ marginTop: '20px' }}>
                Sınıf Oluştur
              </Link>
            </div>
          ) : (
            classrooms.rows.map((classroom) => (
              <Link
                key={classroom.id}
                href={`/teacher/attendance/${classroom.id}`}
                className="class-card"
              >
                <div className="class-icon">
                  <CheckSquare size={24} />
                </div>
                <div className="class-info">
                  <h3>{classroom.name}</h3>
                  <p>Yoklama ekranına git</p>
                </div>
                <ChevronRight size={20} className="arrow" />
              </Link>
            ))
          )}
        </div>
      </main>

      <TeacherBottomNav />
    </div>
  );
}
