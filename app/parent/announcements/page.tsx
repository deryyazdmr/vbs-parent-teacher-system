import Link from "next/link";
import {
  Bell,
  BookOpen,
  CalendarDays,
  ChevronLeft,
  Home,
  MessageCircle,
  Settings,
} from "lucide-react";
import { requireAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import { getParentStudents } from "@/lib/services/parents/students";

type ParentAnnouncementsPageProps = {
  searchParams?: Promise<{
    studentId?: string;
  }>;
};

type AnnouncementRow = {
  id: string;
  title: string;
  content: string;
  createdAt: Date;
  teacherName: string | null;
};

function formatAnnouncementDate(date: Date) {
  return new Date(date).toLocaleString("tr-TR", {
    day: "2-digit",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default async function ParentAnnouncementsPage({
  searchParams,
}: ParentAnnouncementsPageProps) {
  const user = await requireAuth("PARENT");
  const params = searchParams ? await searchParams : {};
  const students = await getParentStudents(user.id);

  if (students.length === 0) {
    return (
      <main className="parent-page">
        <section className="parent-hero">
          <div className="hero-top">
            <Link href="/parent/dashboard" className="hero-icon-button" aria-label="Geri">
              <ChevronLeft size={24} />
            </Link>
            <div>
              <h1 className="hero-title">Duyurular</h1>
              <p className="hero-subtitle">Öğrenci kaydı bulunamadı</p>
            </div>
            <div style={{ width: 56 }} />
          </div>
        </section>
      </main>
    );
  }

  const activeStudent =
    students.find((student) => student.id === params.studentId) ?? students[0];

  const announcements = activeStudent.classroomId
    ? await db.query<AnnouncementRow>(
        `SELECT a."id", a."title", a."content", a."createdAt",
                u."name" as "teacherName"
         FROM "Announcement" a
         JOIN "Teacher" t ON t."id" = a."teacherId"
         LEFT JOIN "User" u ON u."id" = t."userId"
         WHERE a."classroomId" = $1 AND a."isPublished" = true
         ORDER BY a."createdAt" DESC`,
        [activeStudent.classroomId]
      )
    : { rows: [] as AnnouncementRow[] };

  return (
    <main className="parent-page">
      <section className="parent-hero parent-announcements-hero">
        <div className="hero-top">
          <Link
            href={`/parent/dashboard?studentId=${activeStudent.id}`}
            className="hero-icon-button"
            aria-label="Geri"
          >
            <ChevronLeft size={24} />
          </Link>
          <div>
            <h1 className="hero-title">Duyurular</h1>
            <p className="hero-subtitle">{activeStudent.classroomName ?? "Sınıf atanmadı"}</p>
          </div>
          <div style={{ width: 56 }} />
        </div>

        <div className="student-card">
          <div className="student-avatar">
            {activeStudent.name
              .split(" ")
              .map((part) => part[0])
              .join("")
              .slice(0, 2)}
          </div>
          <div>
            <h2 className="student-name">{activeStudent.name}</h2>
            <p className="student-class">
              {activeStudent.teacherName
                ? `Öğretmen: ${activeStudent.teacherName}`
                : "Öğretmen atanmadı"}
            </p>
          </div>
        </div>
      </section>

      <section className="dashboard-section">
        <div className="parent-announcement-list">
          {announcements.rows.length === 0 ? (
            <div className="info-card">
              <p className="info-card-text">Henüz duyuru yok.</p>
            </div>
          ) : (
            announcements.rows.map((announcement) => (
              <article key={announcement.id} className="parent-announcement-card">
                <div className="parent-announcement-icon">
                  <Bell size={22} />
                </div>
                <div>
                  <strong>{announcement.title}</strong>
                  <p>{announcement.content}</p>
                  <span>
                    {announcement.teacherName ?? "Öğretmen"} -{" "}
                    {formatAnnouncementDate(announcement.createdAt)}
                  </span>
                </div>
              </article>
            ))
          )}
        </div>
      </section>

      <nav className="bottom-nav">
        <Link href={`/parent/dashboard?studentId=${activeStudent.id}`} className="bottom-nav-item">
          <Home size={22} />
          <span>Ana Sayfa</span>
        </Link>
        <Link href={`/parent/homeworks?studentId=${activeStudent.id}`} className="bottom-nav-item">
          <BookOpen size={22} />
          <span>Ödevler</span>
        </Link>
        <Link href={`/parent/messages?studentId=${activeStudent.id}`} className="bottom-nav-item">
          <MessageCircle size={22} />
          <span>Mesajlar</span>
        </Link>
        <Link href={`/parent/attendance?studentId=${activeStudent.id}`} className="bottom-nav-item">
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
