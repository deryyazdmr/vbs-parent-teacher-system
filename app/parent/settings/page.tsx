import Link from "next/link";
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
import { getParentStudents } from "@/lib/services/parents/students";
import ParentSettingsControls from "./ParentSettingsControls";
import { parentLogoutAction } from "./actions";

function getInitials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toLocaleUpperCase("tr-TR");
}

export default async function ParentSettingsPage() {
  const user = await requireAuth("PARENT");
  const students = await getParentStudents(user.id);
  const activeStudent = students[0] ?? null;
  const dashboardHref = activeStudent
    ? `/parent/dashboard?studentId=${activeStudent.id}`
    : "/parent/dashboard";
  const studentSummary =
    students.length === 0
      ? "Öğrenci kaydı yok"
      : students.map((student) => student.name).join(", ");

  return (
    <main className="settings-page parent-settings-page">
      <header className="settings-header parent-settings-header">
        <div className="settings-titlebar">
          <Link href={dashboardHref} className="settings-back-button" aria-label="Geri">
            <ChevronLeft size={26} />
          </Link>
          <div>
            <h1>Ayarlar</h1>
            <p>Veli hesabı tercihleri</p>
          </div>
        </div>
      </header>

      <section className="settings-profile-card parent-settings-profile-card">
        <div className="settings-avatar">{getInitials(user.name)}</div>
        <div>
          <h2>{user.name}</h2>
          <p>{user.email}</p>
          <span>{studentSummary}</span>
        </div>
      </section>

      <ParentSettingsControls
        parentName={user.name}
        parentEmail={user.email}
        studentSummary={studentSummary}
      />

      <section className="settings-version-card">
        <strong>Okul İletişim Platformu</strong>
        <span>Versiyon 1.0.0</span>
      </section>

      <form action={parentLogoutAction} className="settings-logout-form">
        <button type="submit">
          <LogOut size={20} />
          Çıkış Yap
        </button>
      </form>

      <nav className="bottom-nav">
        <Link href={dashboardHref} className="bottom-nav-item">
          <Home size={22} />
          <span>Ana Sayfa</span>
        </Link>
        <Link
          href={activeStudent ? `/parent/homeworks?studentId=${activeStudent.id}` : "/parent/homeworks"}
          className="bottom-nav-item"
        >
          <ClipboardCheck size={22} />
          <span>Ödevler</span>
        </Link>
        <Link
          href={activeStudent ? `/parent/messages?studentId=${activeStudent.id}` : "/parent/messages"}
          className="bottom-nav-item"
        >
          <MessageCircle size={22} />
          <span>Mesajlar</span>
        </Link>
        <Link
          href={activeStudent ? `/parent/attendance?studentId=${activeStudent.id}` : "/parent/attendance"}
          className="bottom-nav-item"
        >
          <Calendar size={22} />
          <span>Yoklama</span>
        </Link>
        <Link href="/parent/settings" className="bottom-nav-item active">
          <Settings size={22} />
          <span>Ayarlar</span>
        </Link>
      </nav>
    </main>
  );
}
