import Link from "next/link";
import { requireAuth } from "@/lib/auth";
import { formatCompactClassroomName } from "@/lib/classroom-format";
import { db } from "@/lib/db";
import DeleteHomeworkIconButton from "./DeleteHomeworkIconButton";
import {
  Calendar,
  ChevronLeft,
  ClipboardCheck,
  Clock,
  Eye,
  Home,
  MessageCircle,
  Plus,
  Settings,
} from "lucide-react";
import SuccessBanner from "@/components/SuccessBanner";

type HomeworksPageProps = {
  params: Promise<{
    classCode: string;
  }>;
};

type ClassroomRow = {
  id: string;
  name: string;
};

type HomeworkRow = {
  id: string;
  title: string;
  dueDate: Date;
  subjectName: string;
  submissionCount: string;
  completedCount: string;
};

export default async function TeacherHomeworksPage({ params }: HomeworksPageProps) {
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

  if (!classroom) {
    return <div>Sınıf bulunamadı veya bu sınıfa yetkiniz yok.</div>;
  }

  const homeworks = await db.query<HomeworkRow>(
    `SELECT h."id", h."title", h."dueDate", s."name" as "subjectName",
            COUNT(hs."id")::text as "submissionCount",
            COUNT(hs."id") FILTER (WHERE hs."status" = 'COMPLETED')::text as "completedCount"
     FROM "Homework" h
     JOIN "Subject" s ON s."id" = h."subjectId"
     LEFT JOIN "HomeworkSubmission" hs ON hs."homeworkId" = h."id"
     WHERE h."classroomId" = $1
     GROUP BY h."id", s."name"
     ORDER BY h."createdAt" DESC`,
    [classroom.id]
  );

  const toDateInputValue = (date: Date) => {
    const d = new Date(date);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  };

  const today = new Date();
  const todayDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());

  const tasks = homeworks.rows.map((hw) => {
    const total = Number(hw.submissionCount);
    const completed = Number(hw.completedCount);
    const dueDate = toDateInputValue(hw.dueDate);
    const dueDateObject = new Date(hw.dueDate);
    const dueDateOnly = new Date(
      dueDateObject.getFullYear(),
      dueDateObject.getMonth(),
      dueDateObject.getDate()
    );
    const isDone = total > 0 && completed >= total;
    const isLate = !isDone && dueDateOnly < todayDate;
    const status = isDone ? "done" : isLate ? "late" : "active";

    return {
      id: hw.id,
      title: hw.title,
      subject: hw.subjectName,
      dueDate,
      total,
      completed,
      percent: total > 0 ? Math.round((completed / total) * 100) : 0,
      status,
      isDone,
      isLate,
    };
  });
  const activeHomeworks = tasks.filter((t) => t.status === "active").length;
  const completedHomeworks = tasks.filter((t) => t.status === "done").length;
  const lateHomeworks = tasks.filter((t) => t.status === "late").length;

  return (
    <main className="teacher-homeworks-page">
      <header className="homework-app-header">
        <Link href={`/teacher/classes/${classCode}`} className="homework-back-button" aria-label="Geri">
          <ChevronLeft size={24} />
        </Link>
        <div>
          <h1>Ödev Yönetimi</h1>
          <p>{formatCompactClassroomName(classroom.name)}</p>
        </div>
        <Link
          href={`/teacher/classes/${classCode}/homeworks/new`}
          className="homework-floating-add"
          aria-label="Yeni ödev ekle"
        >
          <Plus size={28} />
        </Link>
      </header>

      <section className="homework-stats-row">
        <div className="homework-stat-card active">
          <strong>{activeHomeworks}</strong>
          <span>Devam Ediyor</span>
        </div>
        <div className="homework-stat-card done">
          <strong>{completedHomeworks}</strong>
          <span>Tamamlandı</span>
        </div>
        <div className="homework-stat-card late">
          <strong>{lateHomeworks}</strong>
          <span>Süre Geçti</span>
        </div>
      </section>

      <section className="homework-list">
        {tasks.length === 0 ? (
          <div className="empty-state">
            <ClipboardCheck size={48} />
            <p>Henüz ödev oluşturulmamış.</p>
          </div>
        ) : (
          tasks.map((hw) => (
            <article key={hw.id} className="homework-card">
              <DeleteHomeworkIconButton
                classCode={classCode}
                homeworkId={hw.id}
                homeworkTitle={hw.title}
              />

              <div className="homework-card-top">
                <span className="homework-subject-pill">{hw.subject}</span>
                <span className={`homework-status-pill ${hw.isLate ? "late" : ""}`}>
                  <Clock size={15} />
                  {hw.isDone ? "Tamamlandı" : hw.isLate ? "Süre Geçti" : "Devam Ediyor"}
                </span>
              </div>

              <h2>{hw.title}</h2>
              <p className="homework-date">Son Tarih: {new Date(hw.dueDate).toLocaleDateString("tr-TR")}</p>

              <div className="homework-progress-head">
                <span>Teslim Durumu</span>
                <strong>
                  {hw.completed}/{hw.total} ({hw.percent}%)
                </strong>
              </div>

              <div className="homework-progress-track" aria-hidden="true">
                <span style={{ width: `${hw.percent}%` }} />
              </div>

              <div className="homework-card-actions">
                <Link
                  href={`/teacher/classes/${classCode}/homeworks/${hw.id}`}
                  className="homework-action-button view"
                >
                  <Eye size={18} />
                  Ödevi Görüntüle
                </Link>
                <Link
                  href={`/teacher/classes/${classCode}/homeworks/${hw.id}?view=evaluate`}
                  className="homework-action-button evaluate"
                >
                  Değerlendir
                </Link>
              </div>
            </article>
          ))
        )}
      </section>

      <SuccessBanner />
    </main>
  );
}
