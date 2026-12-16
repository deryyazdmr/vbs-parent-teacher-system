import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Bell,
  Calendar,
  ChevronLeft,
  ClipboardCheck,
  Home,
  MessageCircle,
  Settings,
} from "lucide-react";
import { requireAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import AnnouncementDialog from "./AnnouncementDialog";
import AnnouncementList from "./AnnouncementList";

type TeacherAnnouncementsPageProps = {
  params: Promise<{
    classCode: string;
  }>;
  searchParams?: Promise<{
    error?: string;
  }>;
};

type ClassroomRow = {
  id: string;
  name: string;
};

type AnnouncementRow = {
  id: string;
  title: string;
  content: string;
  createdAt: Date;
  audienceCount: string;
};

const errorMessages: Record<string, string> = {
  "missing-fields": "Başlık ve duyuru metni zorunlu.",
  "class-not-found": "Sınıf bulunamadı.",
};

export default async function TeacherAnnouncementsPage({
  params,
  searchParams,
}: TeacherAnnouncementsPageProps) {
  const user = await requireAuth("TEACHER");
  const { classCode } = await params;
  const query = searchParams ? await searchParams : {};
  const decodedClassCode = decodeURIComponent(classCode);
  const classPath = `/teacher/classes/${classCode}`;

  const classroomResult = await db.query<ClassroomRow>(
    `SELECT c."id", c."name"
     FROM "Classroom" c
     JOIN "Teacher" t ON t."id" = c."teacherId"
     WHERE c."code" = $1 AND t."userId" = $2
     LIMIT 1`,
    [decodedClassCode, user.id]
  );

  const classroom = classroomResult.rows[0];

  if (!classroom) {
    notFound();
  }

  const [announcements, recipientCountResult] = await Promise.all([
    db.query<AnnouncementRow>(
      `SELECT a."id", a."title", a."content", a."createdAt",
              COUNT(DISTINCT ps."A")::text as "audienceCount"
       FROM "Announcement" a
       LEFT JOIN "Student" s ON s."classroomId" = a."classroomId"
       LEFT JOIN "_ParentStudents" ps ON ps."B" = s."id"
       WHERE a."classroomId" = $1 AND a."isPublished" = true
       GROUP BY a."id"
       ORDER BY a."createdAt" DESC`,
      [classroom.id]
    ),
    db.query<{ count: string }>(
      `SELECT COUNT(DISTINCT ps."A")::text as "count"
       FROM "Student" s
       JOIN "_ParentStudents" ps ON ps."B" = s."id"
       WHERE s."classroomId" = $1`,
      [classroom.id]
    ),
  ]);

  const errorMessage = query.error ? errorMessages[query.error] : null;
  const recipientCount = Number(recipientCountResult.rows[0]?.count ?? 0);
  const announcementItems = announcements.rows.map((announcement) => ({
    id: announcement.id,
    title: announcement.title,
    content: announcement.content,
    createdAt: announcement.createdAt.toISOString(),
    audienceCount: Number(announcement.audienceCount ?? 0),
  }));

  return (
    <main className="teacher-home-page teacher-announcements-page">
      <section className="teacher-home-hero teacher-announcements-hero">
        <div className="teacher-hero-top teacher-titlebar">
          <Link href={classPath} className="teacher-back-link" aria-label="Geri">
            <ChevronLeft size={26} />
          </Link>
          <div>
            <h1>Duyurular</h1>
            <p>{classroom.name}</p>
          </div>
          <AnnouncementDialog
            classCode={classCode}
            recipientCount={recipientCount}
            errorMessage={errorMessage}
          />
        </div>
      </section>

      <section className="announcement-tip-card">
        <Bell size={20} />
        <div>
          <strong>Duyuru İpucu</strong>
          <p>Duyurular seçili sınıftaki tüm velilere bildirim olarak gönderilir.</p>
        </div>
      </section>

      <section className="teacher-section">
        <div className="teacher-announcement-list">
          <AnnouncementList classCode={classCode} announcements={announcementItems} />
        </div>
      </section>

    </main>
  );
}
