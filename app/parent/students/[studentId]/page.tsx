import Link from "next/link";
import { notFound } from "next/navigation";
import {
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ClipboardList,
  Home,
  MessageCircle,
  Settings,
  XCircle,
} from "lucide-react";
import { requireAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import { getParentStudentById } from "@/lib/services/parents/students";

type ParentStudentDetailPageProps = {
  params: Promise<{
    studentId: string;
  }>;
};

type CountRow = {
  count: string;
};

type SubjectAverageRow = {
  subjectId: string;
  subjectName: string;
  average: string;
  gradedCount: string;
};

type SubjectGradeRow = {
  subjectId: string;
  homeworkId: string;
  homeworkTitle: string;
  grade: string;
  evaluatedAt: Date | null;
  dueDate: Date;
};

async function getCount(query: string, params: unknown[]) {
  const result = await db.query<CountRow>(query, params);
  return Number(result.rows[0]?.count ?? 0);
}

function formatAverage(value: string) {
  const average = Number(value);
  if (!Number.isFinite(average)) return value;

  return new Intl.NumberFormat("tr-TR", {
    maximumFractionDigits: 1,
    minimumFractionDigits: Number.isInteger(average) ? 0 : 1,
  }).format(average);
}

function getInitials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export default async function ParentStudentDetailPage({
  params,
}: ParentStudentDetailPageProps) {
  const user = await requireAuth("PARENT");
  const { studentId } = await params;
  const student = await getParentStudentById(user.id, studentId);

  if (!student) {
    notFound();
  }

  const [presentCount, absentCount, pendingHomeworkCount, completedHomeworkCount] =
    await Promise.all([
      getCount(
        `SELECT COUNT(*)::text as "count"
         FROM "Attendance"
         WHERE "studentId" = $1 AND "status" = 'PRESENT'`,
        [student.id]
      ),
      getCount(
        `SELECT COUNT(*)::text as "count"
         FROM "Attendance"
         WHERE "studentId" = $1 AND "status" = 'ABSENT'`,
        [student.id]
      ),
      getCount(
        `SELECT COUNT(*)::text as "count"
         FROM "HomeworkSubmission"
         WHERE "studentId" = $1 AND "status" = 'PENDING'`,
        [student.id]
      ),
      getCount(
        `SELECT COUNT(*)::text as "count"
         FROM "HomeworkSubmission"
         WHERE "studentId" = $1 AND "status" = 'COMPLETED'`,
        [student.id]
      ),
    ]);

  const subjectAveragesResult = await db.query<SubjectAverageRow>(
    `SELECT s."id" as "subjectId",
            s."name" as "subjectName",
            ssa."average"::text as "average",
            ssa."gradedCount"::text as "gradedCount"
     FROM "StudentSubjectAverage" ssa
     JOIN "Subject" s ON s."id" = ssa."subjectId"
     WHERE ssa."studentId" = $1
     ORDER BY s."name" ASC`,
    [student.id]
  );

  const subjectGradesResult = await db.query<SubjectGradeRow>(
    `SELECT h."subjectId",
            h."id" as "homeworkId",
            h."title" as "homeworkTitle",
            hs."grade",
            hs."evaluatedAt",
            h."dueDate"
     FROM "HomeworkSubmission" hs
     JOIN "Homework" h ON h."id" = hs."homeworkId"
     WHERE hs."studentId" = $1
       AND hs."grade" IS NOT NULL
       AND BTRIM(hs."grade") <> ''
     ORDER BY h."dueDate" DESC, h."createdAt" DESC`,
    [student.id]
  );

  const gradesBySubject = subjectGradesResult.rows.reduce<Record<string, SubjectGradeRow[]>>(
    (groups, grade) => ({
      ...groups,
      [grade.subjectId]: [...(groups[grade.subjectId] ?? []), grade],
    }),
    {}
  );

  const totalAttendance = presentCount + absentCount;
  const attendanceRate =
    totalAttendance > 0 ? `${Math.round((presentCount / totalAttendance) * 100)}%` : "100%";

  return (
    <main className="parent-page">
      <section className="parent-hero">
        <div className="hero-top">
          <Link
            href={`/parent/dashboard?studentId=${student.id}`}
            className="hero-icon-button"
            aria-label="Geri"
          >
            <ChevronLeft size={24} />
          </Link>
          <div>
            <h1 className="hero-title">Çocuk Detayı</h1>
            <p className="hero-subtitle">{student.classroomName ?? "Sınıf atanmadı"}</p>
          </div>
          <div style={{ width: 56 }} />
        </div>

        <div className="student-card">
          <div className="student-avatar">{getInitials(student.name)}</div>
          <div>
            <h2 className="student-name">{student.name}</h2>
            <p className="student-class">
              {student.teacherName ? `Öğretmen: ${student.teacherName}` : "Öğretmen atanmadı"}
            </p>
          </div>
        </div>
      </section>

      <section className="dashboard-section">
        <div className="stats-grid">
          <div className="stat-card green">
            <div className="stat-icon">
              <CheckCircle2 size={26} />
            </div>
            <h3 className="stat-value">{attendanceRate}</h3>
            <p className="stat-title">Devam</p>
          </div>
          <div className="stat-card orange">
            <div className="stat-icon">
              <BookOpen size={26} />
            </div>
            <h3 className="stat-value">{pendingHomeworkCount}</h3>
            <p className="stat-title">Bekleyen Ödev</p>
          </div>
          <div className="stat-card red">
            <div className="stat-icon">
              <XCircle size={26} />
            </div>
            <h3 className="stat-value">{absentCount}</h3>
            <p className="stat-title">Devamsızlık</p>
          </div>
        </div>
      </section>

      <section className="dashboard-section">
        <h2 className="section-title">Özet</h2>
        <div className="list-grid">
          <div className="info-card">
            <div className="info-card-top">
              <span className="subject-badge">Sınıf</span>
            </div>
            <h3 className="info-card-title">{student.classroomName ?? "Sınıf atanmadı"}</h3>
            <p className="info-card-text">
              Tamamlanan ödev: {completedHomeworkCount} / Bekleyen ödev: {pendingHomeworkCount}
            </p>
          </div>

          <div className="info-card">
            <div className="info-card-top">
              <span className="subject-badge">Öğretmen</span>
            </div>
            <h3 className="info-card-title">{student.teacherName ?? "Öğretmen atanmadı"}</h3>
            <p className="info-card-text">
              Mesajlaşma ve duyurular sonraki adımda bu bağlantı üzerinden çalışacak.
            </p>
          </div>
        </div>
      </section>

      <section id="ders-ortalamalari" className="dashboard-section">
        <h2 className="section-title">Ders Ortalamaları</h2>
        {subjectAveragesResult.rows.length === 0 ? (
          <div className="info-card">
            <p className="info-card-text">Henüz not girilmiş ders bulunmuyor.</p>
          </div>
        ) : (
          <div className="subject-average-grid">
            {subjectAveragesResult.rows.map((subjectAverage) => (
              <article key={subjectAverage.subjectId} className="subject-average-card">
                <div className="subject-average-top">
                  <div>
                    <span className="subject-badge">{subjectAverage.subjectName}</span>
                    <p>{Number(subjectAverage.gradedCount)} not üzerinden</p>
                  </div>
                  <strong>{formatAverage(subjectAverage.average)}</strong>
                </div>
                <div className="subject-grade-list">
                  {(gradesBySubject[subjectAverage.subjectId] ?? []).map((grade) => (
                    <div key={grade.homeworkId} className="subject-grade-row">
                      <div>
                        <span>{grade.homeworkTitle}</span>
                        <small>
                          {new Date(grade.evaluatedAt ?? grade.dueDate).toLocaleDateString("tr-TR")}
                        </small>
                      </div>
                      <b>{grade.grade}</b>
                    </div>
                  ))}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="dashboard-section">
        <h2 className="section-title">Hızlı Erişim</h2>
        <div className="quick-grid">
          <Link href={`/parent/homeworks?studentId=${student.id}`} className="quick-card orange">
            <div className="quick-icon">
              <ClipboardList size={28} />
            </div>
            <span className="quick-title">Ödevler</span>
          </Link>
          <Link href={`/parent/attendance?studentId=${student.id}`} className="quick-card purple">
            <div className="quick-icon">
              <CalendarDays size={28} />
            </div>
            <span className="quick-title">Yoklama</span>
          </Link>
        </div>
      </section>

      <nav className="bottom-nav">
        <Link href={`/parent/dashboard?studentId=${student.id}`} className="bottom-nav-item">
          <Home size={22} />
          <span>Ana Sayfa</span>
        </Link>
        <Link href={`/parent/homeworks?studentId=${student.id}`} className="bottom-nav-item">
          <BookOpen size={22} />
          <span>Ödevler</span>
        </Link>
        <Link href={`/parent/messages?studentId=${student.id}`} className="bottom-nav-item">
          <MessageCircle size={22} />
          <span>Mesajlar</span>
        </Link>
        <Link href={`/parent/attendance?studentId=${student.id}`} className="bottom-nav-item">
          <CalendarDays size={22} />
          <span>Yoklama</span>
        </Link>
        <Link href="/parent/settings" className="bottom-nav-item">
          <Settings size={22} />
          <span>Ayarlar</span>
        </Link>
      </nav>
    </main>
  );
}
