import Link from "next/link";
import {
  UserRound,
  BookOpen,
  Bell,
  MessageCircle,
  CalendarDays,
  Settings,
  ClipboardList,
  AlertCircle,
  GraduationCap,
} from "lucide-react";
import { requireAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import { getParentStudents, ParentStudentSummary } from "@/lib/services/parents/students";

export const dynamic = "force-dynamic";

type DashboardHomework = {
  id: string;
  title: string;
  dueDate: string;
  status: "PENDING" | "COMPLETED";
  subjectName: string;
};

type DashboardStudent = {
  id: string;
  name: string;
  classroomName: string;
  homeworks: DashboardHomework[];
  attendanceRate: string;
};

type AttendanceRow = {
  status: "PRESENT" | "ABSENT" | "LATE";
};

type HomeworkRow = {
  id: string;
  title: string;
  dueDate: Date;
  subjectName: string;
  status: "PENDING" | "COMPLETED" | "NOT_COMPLETED" | null;
};

type CountRow = {
  count: string;
};

async function getDashboardStudent(student: ParentStudentSummary): Promise<DashboardStudent> {
  try {
    // Calculate attendance rate
    const attendanceResult = await db.query<AttendanceRow>(
      `SELECT "status"
       FROM "Attendance"
       WHERE "studentId" = $1`,
      [student.id]
    );

    const totalRecords = attendanceResult.rows.length;
    let attendanceRate = "100%";
    if (totalRecords > 0) {
      const presentRecords = attendanceResult.rows.filter(
        (a) => a.status === "PRESENT"
      ).length;
      attendanceRate = `${Math.round((presentRecords / totalRecords) * 100)}%`;
    }

    // Fetch homeworks for the student's classroom
    const homeworkResult = student.classroomId
      ? await db.query<HomeworkRow>(
          `SELECT h."id", h."title", h."dueDate", s."name" as "subjectName", hs."status"
           FROM "Homework" h
           JOIN "Subject" s ON s."id" = h."subjectId"
           LEFT JOIN "HomeworkSubmission" hs
             ON hs."homeworkId" = h."id" AND hs."studentId" = $2
           WHERE h."classroomId" = $1
             AND h."publishStatus" = 'PUBLISHED'
           ORDER BY h."dueDate" ASC`,
          [student.classroomId, student.id]
        )
      : { rows: [] as HomeworkRow[] };

    return {
      id: student.id,
      name: student.name,
      classroomName: student.classroomName ?? "Sınıf atanmadı",
      attendanceRate,
      homeworks: homeworkResult.rows.map((hw) => {
        // Extraction to avoid 1-day shifting
        const d = new Date(hw.dueDate);
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, "0");
        const day = String(d.getDate()).padStart(2, "0");

        // The student's specific status for this homework
        const status = hw.status === "COMPLETED" ? "COMPLETED" : "PENDING";
        
        return {
          id: hw.id,
          title: hw.title,
          dueDate: `${year}-${month}-${day}`, // Send as string
          status,
          subjectName: hw.subjectName,
        };
      }),
    };
  } catch (error) {
    console.error("--- DASHBOARD DATA FETCH ERROR ---");
    console.error(error);
    // Throwing instead of returning null ensures the error is visible to the developer/system
    // and doesn't show a misleading "No Student Found" message.
    throw error;
  }
}

type ParentDashboardPageProps = {
  searchParams?: Promise<{
    studentId?: string;
  }>;
};

export default async function ParentDashboardPage({
  searchParams,
}: ParentDashboardPageProps) {
  const user = await requireAuth("PARENT");
  const params = searchParams ? await searchParams : {};
  const students = await getParentStudents(user.id);
  const selectedStudent = students.find((item) => item.id === params.studentId) ?? students[0] ?? null;
  const student = selectedStudent ? await getDashboardStudent(selectedStudent) : null;
  const unreadNotificationsResult = await db.query<CountRow>(
    `SELECT COUNT(*)::text as "count"
     FROM "Notification"
     WHERE "recipientUserId" = $1
       AND "isRead" = false
       AND "studentId" = $2`,
    [user.id, student?.id ?? null]
  );
  const unreadNotifications = Number(unreadNotificationsResult.rows[0]?.count ?? 0);

  if (!student) {
    return (
      <main className="parent-page">
        <section className="parent-hero">
          <div className="hero-top">
            <h1 className="hero-title">Hoş Geldiniz</h1>
            <p className="hero-subtitle">Veli Paneli</p>
          </div>
        </section>

        <section className="dashboard-section" style={{ marginTop: "40px" }}>
          <div
            className="info-card"
            style={{
              padding: "40px 20px",
              textAlign: "center",
              border: "1px dashed #cbd5e1",
            }}
          >
            <AlertCircle size={48} color="#64748b" style={{ margin: "0 auto 16px" }} />
            <h3
              style={{
                fontSize: "20px",
                color: "#1e293b",
                marginBottom: "8px",
              }}
            >
              Öğrenci Kaydı Bulunamadı
            </h3>
            <p style={{ color: "#64748b", lineHeight: "1.6" }}>
              Hesabınıza bağlı bir öğrenci kaydı bulunamadı. Lütfen okul yönetimi ile
              iletişime geçerek hesabınızın öğrenci ile eşleştirilmesini isteyin.
            </p>
          </div>
        </section>

        <nav className="bottom-nav">
          <Link href="/parent/dashboard" className="bottom-nav-item active">
            <UserRound size={22} />
            <span>Ana Sayfa</span>
          </Link>
          <Link href="/parent/settings" className="bottom-nav-item">
            <Settings size={22} />
            <span>Ayarlar</span>
          </Link>
        </nav>
      </main>
    );
  }

  const pendingHomeworks = student.homeworks.filter(
    (hw) => hw.status === "PENDING"
  );

  const completedHomeworks = student.homeworks.filter(
    (hw) => hw.status === "COMPLETED"
  );

  const stats = [
    {
      title: "Devam Durumu",
      value: student.attendanceRate,
      icon: <UserRound size={26} />,
      className: "stat-card green",
    },
    {
      title: "Bekleyen Ödev",
      value: String(pendingHomeworks.length),
      icon: <BookOpen size={26} />,
      className: "stat-card orange",
    },
    {
      title: "Tamamlanan",
      value: String(completedHomeworks.length),
      icon: <Bell size={26} />,
      className: "stat-card red",
    },
  ];

  const quickLinks = [
    {
      title: "Ödevler",
      href: `/parent/homeworks?studentId=${student.id}`,
      icon: <ClipboardList size={28} />,
      className: "quick-card orange",
    },
    {
      title: "Mesajlar",
      href: `/parent/messages?studentId=${student.id}`,
      icon: <MessageCircle size={28} />,
      className: "quick-card purple",
    },
    {
      title: "Duyurular",
      href: `/parent/announcements?studentId=${student.id}`,
      icon: <Bell size={28} />,
      className: "quick-card blue",
    },
    {
      title: "Notlar",
      href: `/parent/students/${student.id}#ders-ortalamalari`,
      icon: <GraduationCap size={28} />,
      className: "quick-card green",
    },
  ];

  return (
    <main className="parent-page">
      <section className="parent-hero">
        <div className="hero-top">
          <div>
            <h1 className="hero-title">Hoş Geldiniz</h1>
            <p className="hero-subtitle">Veli Paneli</p>
          </div>

          <Link
            href={`/parent/notifications?studentId=${student.id}`}
            className="hero-icon-button parent-notification-entry"
          >
            <Bell size={24} />
            {unreadNotifications > 0 && <span>{unreadNotifications}</span>}
          </Link>
        </div>

        <Link
          href={`/parent/students/${student.id}`}
          className="student-card"
          style={{ textDecoration: "none" }}
        >
          <div className="student-avatar">
            {student.name
              .split(" ")
              .map((part) => part[0])
              .join("")
              .slice(0, 2)}
          </div>

          <div>
            <h2 className="student-name">{student.name}</h2>
            <p className="student-class">{student.classroomName}</p>
          </div>
        </Link>

        {students.length > 1 && (
          <div className="parent-top-student-selector">
            {students.map((item) => (
              <Link
                key={item.id}
                href={`/parent/dashboard?studentId=${item.id}`}
                className={item.id === student.id ? "active" : ""}
              >
                <strong>{item.name}</strong>
                <span>{item.classroomName ?? "Sınıf atanmadı"}</span>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="dashboard-section">
        <div className="stats-grid">
          {stats.map((item, index) => {
            const cardContent = (
              <div key={index} className={item.className}>
                <div className="stat-icon">{item.icon}</div>
                <h3 className="stat-value">{item.value}</h3>
                <p className="stat-title">{item.title}</p>
              </div>
            );

            if (item.title === "Devam Durumu") {
              return (
                <Link
                  key={index}
                  href={`/parent/attendance?studentId=${student.id}`}
                  style={{ textDecoration: "none" }}
                >
                  {cardContent}
                </Link>
              );
            }

            return cardContent;
          })}
        </div>
      </section>

      <section className="dashboard-section">
        <h2 className="section-title">Hızlı Erişim</h2>

        <div className="quick-grid">
          {quickLinks.map((item, index) => (
            <Link key={index} href={item.href} className={item.className}>
              <div className="quick-icon">{item.icon}</div>
              <span className="quick-title">{item.title}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="dashboard-section">
        <div className="section-head-row">
          <h2 className="section-title">Bekleyen Ödevler</h2>
          <Link href={`/parent/homeworks?studentId=${student.id}`} className="section-link">
            Tümü
          </Link>
        </div>

        <div className="list-grid">
          {pendingHomeworks.length === 0 ? (
            <div className="info-card">
              <p className="info-card-text">Bekleyen ödev bulunmuyor.</p>
            </div>
          ) : (
            pendingHomeworks.map((item) => (
              <div key={item.id} className="info-card">
                <div className="info-card-top">
                  <span className="subject-badge">{item.subjectName}</span>
                </div>

                <h3 className="info-card-title">{item.title}</h3>
                <p className="info-card-meta">
                  Son Tarih: {new Date(item.dueDate).toLocaleDateString("tr-TR")}
                </p>
              </div>
            ))
          )}
        </div>
      </section>

      <nav className="bottom-nav">
        <Link href={`/parent/dashboard?studentId=${student.id}`} className="bottom-nav-item active">
          <UserRound size={22} />
          <span>Ana Sayfa</span>
        </Link>

        <Link href={`/parent/homeworks?studentId=${student.id}`} className="bottom-nav-item">
          <ClipboardList size={22} />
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
