import Link from "next/link";
import {
  Bell,
  BookOpen,
  CalendarDays,
  CheckCheck,
  ChevronLeft,
  Home,
  MessageCircle,
  Settings,
} from "lucide-react";
import { requireAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import { getParentStudents } from "@/lib/services/parents/students";
import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "./actions";

type NotificationRow = {
  id: string;
  type: string;
  title: string;
  body: string;
  href: string | null;
  isRead: boolean;
  createdAt: Date;
};

type ParentNotificationsPageProps = {
  searchParams?: Promise<{
    studentId?: string;
  }>;
};

function formatNotificationDate(date: Date) {
  return new Date(date).toLocaleString("tr-TR", {
    day: "2-digit",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getTypeLabel(type: string) {
  if (type === "MESSAGE") return "Mesaj";
  if (type === "ANNOUNCEMENT") return "Duyuru";
  if (type === "HOMEWORK") return "Ödev";
  return "Bildirim";
}

export default async function ParentNotificationsPage({
  searchParams,
}: ParentNotificationsPageProps) {
  const user = await requireAuth("PARENT");
  const params = searchParams ? await searchParams : {};
  const students = await getParentStudents(user.id);
  const activeStudent = students.find((student) => student.id === params.studentId) ?? students[0] ?? null;

  if (!activeStudent) {
    return (
      <main className="parent-page">
        <section className="parent-hero parent-notifications-hero">
          <div className="hero-top">
            <Link href="/parent/dashboard" className="hero-icon-button" aria-label="Geri">
              <ChevronLeft size={24} />
            </Link>
            <div>
              <h1 className="hero-title">Bildirimler</h1>
              <p className="hero-subtitle">Öğrenci kaydı bulunamadı</p>
            </div>
            <div style={{ width: 56 }} />
          </div>
        </section>
      </main>
    );
  }

  const notifications = await db.query<NotificationRow>(
    `SELECT "id", "type", "title", "body", "href", "isRead", "createdAt"
     FROM "Notification"
     WHERE "recipientUserId" = $1
       AND "studentId" = $2
     ORDER BY "createdAt" DESC
     LIMIT 80`,
    [user.id, activeStudent.id]
  );

  const unreadCount = notifications.rows.filter((notification) => !notification.isRead).length;

  return (
    <main className="parent-page">
      <section className="parent-hero parent-notifications-hero">
        <div className="hero-top">
          <Link
            href={`/parent/dashboard?studentId=${activeStudent.id}`}
            className="hero-icon-button"
            aria-label="Geri"
          >
            <ChevronLeft size={24} />
          </Link>
          <div>
            <h1 className="hero-title">Bildirimler</h1>
            <p className="hero-subtitle">
              {unreadCount > 0 ? `${unreadCount} okunmamış bildirim` : "Tüm bildirimler okundu"}
            </p>
            <p className="hero-subtitle">{activeStudent.name}</p>
          </div>
          <form action={markAllNotificationsReadAction}>
            <input type="hidden" name="studentId" value={activeStudent.id} />
            <button
              type="submit"
              className="hero-icon-button"
              aria-label="Tümünü okundu işaretle"
              disabled={unreadCount === 0}
            >
              <CheckCheck size={24} />
            </button>
          </form>
        </div>
      </section>

      <section className="dashboard-section">
        <div className="parent-notification-list">
          {notifications.rows.length === 0 ? (
            <div className="info-card">
              <p className="info-card-text">Henüz bildirim yok.</p>
            </div>
          ) : (
            notifications.rows.map((notification) => (
              <article
                key={notification.id}
                className={`parent-notification-card ${notification.isRead ? "read" : "unread"}`}
              >
                <div className="parent-notification-icon">
                  <Bell size={22} />
                </div>
                <div>
                  <span>{getTypeLabel(notification.type)}</span>
                  <strong>{notification.title}</strong>
                  <p>{notification.body}</p>
                  <small>{formatNotificationDate(notification.createdAt)}</small>
                </div>
                <form action={markNotificationReadAction}>
                  <input type="hidden" name="notificationId" value={notification.id} />
                  <input
                    type="hidden"
                    name="href"
                    value={notification.href ?? "/parent/notifications"}
                  />
                  <button type="submit">
                    {notification.isRead ? "Aç" : "Oku"}
                  </button>
                </form>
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
