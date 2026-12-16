import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Calendar,
  ChevronLeft,
  ClipboardCheck,
  Home,
  LogOut,
  MessageCircle,
  Settings,
} from "lucide-react";
import { requireAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import { normalizeTeacherMessageSettings } from "@/lib/services/message-settings";
import { logoutAction } from "./actions";
import SettingsControls from "./SettingsControls";

type TeacherSettingsPageProps = {
  params: Promise<{
    classCode: string;
  }>;
};

export default async function TeacherSettingsPage({
  params,
}: TeacherSettingsPageProps) {
  const user = await requireAuth("TEACHER");
  const { classCode } = await params;
  const decodedClassCode = decodeURIComponent(classCode);
  const classPath = `/teacher/classes/${classCode}`;

  const classroom = await db.query<{
    name: string;
    messageMode: string | null;
    messageStart: string | null;
    messageEnd: string | null;
  }>(
    `SELECT c."name", t."messageMode", t."messageStart", t."messageEnd"
     FROM "Classroom" c
     JOIN "Teacher" t ON t."id" = c."teacherId"
     WHERE c."code" = $1 AND t."userId" = $2
     LIMIT 1`,
    [decodedClassCode, user.id]
  );

  const className = classroom.rows[0]?.name;

  if (!className) {
    notFound();
  }

  const messageSettings = normalizeTeacherMessageSettings({
    mode: classroom.rows[0]?.messageMode as "window" | "always" | "closed" | undefined,
    start: classroom.rows[0]?.messageStart ?? undefined,
    end: classroom.rows[0]?.messageEnd ?? undefined,
  });

  const initials = user.name
    .split(" ")
    .map((part: string) => part[0])
    .join("")
    .slice(0, 2)
    .toLocaleUpperCase("tr-TR");

  return (
    <main className="settings-page">
      <header className="settings-header">
        <div className="settings-titlebar">
          <Link href={classPath} className="settings-back-button" aria-label="Geri">
            <ChevronLeft size={26} />
          </Link>
          <div>
            <h1>Ayarlar</h1>
            <p>Uygulama tercihleri</p>
          </div>
        </div>
      </header>

      <section className="settings-profile-card">
        <div className="settings-avatar">{initials}</div>
        <div>
          <h2>{user.name}</h2>
          <p>{user.email}</p>
          <span>{className.toLocaleUpperCase("tr-TR")} Sınıf Öğretmeni</span>
        </div>
      </section>

      <SettingsControls
        teacherName={user.name}
        teacherEmail={user.email}
        className={`${className.toLocaleUpperCase("tr-TR")} Sınıf Öğretmeni`}
        messageMode={messageSettings.mode}
        messageStart={messageSettings.start}
        messageEnd={messageSettings.end}
      />

      <section className="settings-version-card">
        <strong>Okul İletişim Platformu</strong>
        <span>Versiyon 1.0.0</span>
      </section>

      <form action={logoutAction} className="settings-logout-form">
        <button type="submit">
          <LogOut size={20} />
          Çıkış Yap
        </button>
      </form>

    </main>
  );
}
