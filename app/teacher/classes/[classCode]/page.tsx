import Link from "next/link";
import {
  Bell,
  BookOpen,
  Calendar,
  CheckSquare,
  ClipboardCheck,
  Home,
  MessageCircle,
  Settings,
  Users,
  Utensils,
  AlertCircle,
} from "lucide-react";
import { requireAuth } from "@/lib/auth";
import { getBaseUrl } from "@/lib/base-url";
import { formatClassroomName } from "@/lib/classroom-format";
import { db } from "@/lib/db";
import { dateStringToPrismaDate, getTodayDateString } from "@/lib/dateOnly";
import { getClassMenuDays } from "@/lib/services/menu";
import ClassQrButton from "./ClassQrButton";
import ClassSwitcher from "@/components/teacher/ClassSwitcher";

type TeacherClassPageProps = {
  params: Promise<{
    classCode: string;
  }>;
};

type ClassroomRow = {
  id: string;
  name: string;
  code: string | null;
};

type CountRow = {
  count: string;
};

type StudentRow = {
  id: string;
  name: string;
};

export default async function TeacherClassPage({
  params,
}: TeacherClassPageProps) {
  const user = await requireAuth("TEACHER");
  const baseUrl = await getBaseUrl();
  const { classCode } = await params;
  const decodedClassCode = decodeURIComponent(classCode);
  const classPath = `/teacher/classes/${classCode}`;

  const todayDate = dateStringToPrismaDate(getTodayDateString());

  // Fetch classroom data and stats
  const classroomResult = await db.query<ClassroomRow>(
    `SELECT "id", "name", "code"
     FROM "Classroom"
     WHERE "code" = $1 AND "teacherId" = (
       SELECT "id" FROM "Teacher" WHERE "userId" = $2
     )
     LIMIT 1`,
    [decodedClassCode, user.id]
  );

  const classroom = classroomResult.rows[0] || null;

  if (!classroom) {
    return (
      <main className="teacher-home-page">
        <section className="teacher-section" style={{ textAlign: 'center', paddingTop: '100px' }}>
          <AlertCircle size={48} color="#ef4444" style={{ margin: '0 auto 16px' }} />
          <h1>Sınıf Bulunamadı</h1>
          <p>Sınıf kodu hatalı veya silinmiş olabilir.</p>
          <Link href="/teacher/dashboard" className="teacher-small-button" style={{ marginTop: '20px', display: 'inline-block' }}>
            Panele Dön
          </Link>
        </section>
      </main>
    );
  }

  const [
    studentCountResult,
    presentCountResult,
    pendingHomeworkCountResult,
    announcementCountResult,
    studentsResult,
    classroomsResult,
  ] = await Promise.all([
    db.query<CountRow>(
      `SELECT COUNT(*)::text as "count"
       FROM "Student"
       WHERE "classroomId" = $1`,
      [classroom.id]
    ),
    db.query<CountRow>(
      `SELECT COUNT(*)::text as "count"
       FROM "Attendance"
       WHERE "classroomId" = $1 AND "date" = $2 AND "status" = 'PRESENT'`,
      [classroom.id, todayDate]
    ),
    db.query<CountRow>(
      `SELECT COUNT(*)::text as "count"
       FROM (
         SELECT h."id"
         FROM "Homework" h
         LEFT JOIN "HomeworkSubmission" hs ON hs."homeworkId" = h."id"
         WHERE h."classroomId" = $1
         GROUP BY h."id"
         HAVING COUNT(hs."id") = 0
            OR COUNT(hs."id") FILTER (WHERE hs."status" = 'COMPLETED') < COUNT(hs."id")
       ) pending_homeworks`,
      [classroom.id]
    ),
    db.query<CountRow>(
      `SELECT COUNT(*)::text as "count"
       FROM "Announcement"
       WHERE "classroomId" = $1 AND "isPublished" = true`,
      [classroom.id]
    ),
    db.query<StudentRow>(
      `SELECT "id", "name"
       FROM "Student"
       WHERE "classroomId" = $1
       ORDER BY "name" ASC
       LIMIT 3`,
      [classroom.id]
    ),
    db.query<{ name: string; code: string }>(
      `SELECT c."name", c."code"
       FROM "Classroom" c
       JOIN "Teacher" t ON t."id" = c."teacherId"
       WHERE t."userId" = $1 AND c."code" IS NOT NULL
       ORDER BY c."name" ASC`,
      [user.id]
    ),
  ]);

  const studentCount = Number(studentCountResult.rows[0]?.count ?? 0);
  const presentCount = Number(presentCountResult.rows[0]?.count ?? 0);
  const pendingHomeworkCount = Number(pendingHomeworkCountResult.rows[0]?.count ?? 0);
  const announcementCount = Number(announcementCountResult.rows[0]?.count ?? 0);
  const classDisplayName = formatClassroomName(classroom.name);
  const menuDays = await getClassMenuDays(classroom.id);
  const todayMenu =
    menuDays.find((day) => day.date === getTodayDateString()) ?? menuDays[0] ?? null;
  const menuEntries = todayMenu?.entries ?? [];

  const stats = [
    {
      title: "Toplam Öğrenci",
      value: studentCount,
      icon: <Users size={23} />,
      colorClass: "blue-icon",
      link: `${classPath}/students`
    },
    {
      title: "Bugün Devam",
      value: presentCount,
      icon: <ClipboardCheck size={23} />,
      colorClass: "green-icon",
      link: `${classPath}/attendance`
    },
    {
      title: "Bekleyen Ödev",
      value: pendingHomeworkCount,
      icon: <BookOpen size={23} />,
      colorClass: "orange-icon",
      link: `${classPath}/homeworks`
    },
    {
      title: "Duyurular",
      value: announcementCount,
      icon: <Bell size={23} />,
      colorClass: "purple-icon",
      link: `${classPath}/announcements`
    }
  ];

  return (
    <main className="teacher-home-page">
      <section className="teacher-home-hero">
        <div className="teacher-hero-top">
          <div>
            <h1>{classDisplayName}</h1>
            <p>Öğretmen: {user.name}</p>
          </div>

          <ClassQrButton
            className={classDisplayName}
            classCode={decodedClassCode}
            joinUrl={`${baseUrl}/login/parent/register?classCode=${encodeURIComponent(decodedClassCode)}`}
          />
        </div>

        <ClassSwitcher
          classrooms={classroomsResult.rows.map((item) => ({
            ...item,
            name: formatClassroomName(item.name),
          }))}
          currentClassCode={decodedClassCode}
        />
      </section>

      <section className="teacher-stats-grid">
        {stats.map((stat, i) => (
          <Link key={i} href={stat.link} className="teacher-stat-card">
            <span className={`teacher-stat-icon ${stat.colorClass}`}>
              {stat.icon}
            </span>
            <strong>{stat.value}</strong>
            <p>{stat.title}</p>
          </Link>
        ))}
      </section>

      <section className="teacher-section">
        <h2>Hızlı İşlemler</h2>

        <div className="teacher-actions-grid">
          <Link href={`${classPath}/attendance`} className="teacher-action-card bg-blue">
            <strong>
              <CheckSquare size={24} /> Yoklama Al
            </strong>
            <span className="action-label-sub">Başlat</span>
          </Link>

          <Link href={`${classPath}/homeworks`} className="teacher-action-card bg-green">
            <strong>
              <BookOpen size={21} /> Ödev Ekle
            </strong>
            <span className="action-label-sub">Yeni Oluştur</span>
          </Link>
        </div>
      </section>

      <section className="teacher-menu-card">
        <div className="teacher-menu-header">
          <h2>
            <Utensils size={19} />
            Bugünün Menüsü
          </h2>
          <Link href={`${classPath}/menu`}>Tümü</Link>
        </div>
        {menuEntries.map((entry) => (
          <div key={entry.id} className="teacher-menu-row">
            <span>{entry.label}:</span>
            <strong>{entry.value || "Henüz girilmedi"}</strong>
          </div>
        ))}
      </section>

      <section className="teacher-section">
        <h2>Son Öğrenci Hareketleri</h2>
        <div className="teacher-activity-list">
          {studentsResult.rows.length === 0 ? (
            <p className="empty-msg">Henüz bir aktivite bulunmuyor.</p>
          ) : (
            studentsResult.rows.map((student) => (
              <div key={student.id} className="teacher-activity-item">
                <div>
                  <strong>{student.name} eklendi</strong>
                  <p>Yeni öğrenci kaydı</p>
                  <span style={{ color: '#94a3b8', fontSize: '12px' }}>Sistem Kaydı</span>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

    </main>
  );
}
