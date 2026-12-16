"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  Clock,
  Eye,
  FileText,
  Home,
  MessageCircle,
  Settings,
  X,
} from "lucide-react";

type ParentHomeworkStatus = "PENDING" | "COMPLETED" | "NOT_COMPLETED";

type ParentHomeworkAttachment = {
  id: string;
  originalName: string;
  mimeType: string;
  fileSize: number;
};

export type ParentHomeworkItem = {
  id: string;
  homeworkId: string;
  title: string;
  description: string;
  dueDate: string;
  subjectName: string;
  status: ParentHomeworkStatus;
  grade: string | null;
  feedback: string | null;
  attachments: ParentHomeworkAttachment[];
};

type ParentHomeworksClientProps = {
  activeStudentId: string;
  studentName: string;
  classroomName: string;
  homeworks: ParentHomeworkItem[];
};

function formatDateTR(dateString: string) {
  return new Date(dateString).toLocaleDateString("tr-TR");
}

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getHomeworkState(homework: ParentHomeworkItem) {
  const today = new Date();
  const todayOnly = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const due = new Date(homework.dueDate);
  const dueOnly = new Date(due.getFullYear(), due.getMonth(), due.getDate());
  const isLate = homework.status !== "COMPLETED" && dueOnly < todayOnly;

  if (homework.status === "COMPLETED") {
    return {
      label: "Tamamlandı",
      className: "completed",
      icon: <CheckCircle2 size={15} />,
      isLate,
    };
  }

  if (homework.status === "NOT_COMPLETED") {
    return {
      label: "Yapılmadı",
      className: "failed",
      icon: <X size={15} />,
      isLate,
    };
  }

  return {
    label: "Bekliyor",
    className: "pending",
    icon: <Clock size={15} />,
    isLate,
  };
}

export default function ParentHomeworksClient({
  activeStudentId,
  studentName,
  classroomName,
  homeworks,
}: ParentHomeworksClientProps) {
  const [selectedHomework, setSelectedHomework] = useState<ParentHomeworkItem | null>(null);

  const stats = useMemo(() => {
    const completed = homeworks.filter((homework) => homework.status === "COMPLETED").length;
    const pending = homeworks.filter((homework) => homework.status === "PENDING").length;

    return {
      total: homeworks.length,
      pending,
      completed,
    };
  }, [homeworks]);

  return (
    <main className="parent-homeworks-page">
      <header className="parent-homeworks-hero">
        <Link
          href={`/parent/dashboard?studentId=${activeStudentId}`}
          className="parent-homeworks-back"
          aria-label="Geri"
        >
          <ChevronLeft size={26} />
        </Link>
        <div>
          <h1>Ödevler</h1>
          <p>
            {studentName} - {classroomName}
          </p>
        </div>
      </header>

      <section className="parent-homework-stats">
        <div className="parent-homework-stat">
          <strong>{stats.total}</strong>
          <span>Toplam</span>
        </div>
        <div className="parent-homework-stat pending">
          <strong>{stats.pending}</strong>
          <span>Bekliyor</span>
        </div>
        <div className="parent-homework-stat completed">
          <strong>{stats.completed}</strong>
          <span>Tamamlandı</span>
        </div>
      </section>

      <section className="parent-homework-list">
        {homeworks.length === 0 ? (
          <div className="parent-homework-empty">
            <BookOpen size={42} />
            <p>Henüz ödev verilmemiş.</p>
          </div>
        ) : (
          homeworks.map((homework) => {
            const state = getHomeworkState(homework);

            return (
              <article key={homework.id} className="parent-homework-card">
                <button
                  type="button"
                  className="parent-homework-view"
                  onClick={() => setSelectedHomework(homework)}
                  aria-label={`${homework.title} detayları`}
                >
                  <Eye size={20} />
                </button>

                <div className="parent-homework-pills">
                  <span className="parent-subject-pill">{homework.subjectName}</span>
                  <span className={`parent-status-pill ${state.className}`}>
                    {state.icon}
                    {state.label}
                  </span>
                  {state.isLate && <span className="parent-late-pill">Süre Geçti</span>}
                </div>

                <h2>{homework.title}</h2>
                <p>{homework.description}</p>
                <div className="parent-homework-date">
                  <Clock size={16} />
                  <span>Son Tarih: {formatDateTR(homework.dueDate)}</span>
                </div>
              </article>
            );
          })
        )}
      </section>

      <nav className="bottom-nav">
        <Link href={`/parent/dashboard?studentId=${activeStudentId}`} className="bottom-nav-item">
          <Home size={22} />
          <span>Ana Sayfa</span>
        </Link>
        <Link href={`/parent/homeworks?studentId=${activeStudentId}`} className="bottom-nav-item active">
          <BookOpen size={22} />
          <span>Ödevler</span>
        </Link>
        <Link href={`/parent/messages?studentId=${activeStudentId}`} className="bottom-nav-item">
          <MessageCircle size={22} />
          <span>Mesajlar</span>
        </Link>
        <Link href={`/parent/attendance?studentId=${activeStudentId}`} className="bottom-nav-item">
          <CalendarDays size={22} />
          <span>Yoklama</span>
        </Link>
        <Link href="/parent/settings" className="bottom-nav-item">
          <Settings size={22} />
          <span>Ayarlar</span>
        </Link>
      </nav>

      {selectedHomework && (
        <div className="parent-homework-modal-backdrop" onClick={() => setSelectedHomework(null)}>
          <section
            className="parent-homework-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="parent-homework-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <header>
              <h2 id="parent-homework-modal-title">Ödev Detayı</h2>
              <button type="button" onClick={() => setSelectedHomework(null)} aria-label="Kapat">
                <X size={23} />
              </button>
            </header>

            <div className="parent-homework-modal-body">
              <span className="parent-subject-pill">{selectedHomework.subjectName}</span>
              <h3>{selectedHomework.title}</h3>

              <div className="parent-modal-section">
                <strong>Açıklama</strong>
                <p>{selectedHomework.description}</p>
              </div>

              <div className="parent-modal-section">
                <strong>Son Teslim Tarihi</strong>
                <p>{formatDateTR(selectedHomework.dueDate)}</p>
              </div>

              <div className="parent-modal-section">
                <strong>Durum</strong>
                <span className={`parent-status-pill ${getHomeworkState(selectedHomework).className}`}>
                  {getHomeworkState(selectedHomework).icon}
                  {getHomeworkState(selectedHomework).label}
                </span>
              </div>

              {(selectedHomework.grade || selectedHomework.feedback) && (
                <div className="parent-modal-section parent-teacher-note">
                  {selectedHomework.grade && (
                    <p>
                      <strong>Not:</strong> {selectedHomework.grade}
                    </p>
                  )}
                  {selectedHomework.feedback && (
                    <p>
                      <strong>Öğretmen Notu:</strong> {selectedHomework.feedback}
                    </p>
                  )}
                </div>
              )}

              <div className="parent-modal-section">
                <strong>Ekler</strong>
                {selectedHomework.attachments.length === 0 ? (
                  <p>Ek dosya yok.</p>
                ) : (
                  <div className="parent-attachment-list">
                    {selectedHomework.attachments.map((attachment) => (
                      <a
                        key={attachment.id}
                        href={`/api/files/homework-attachments/${attachment.id}?inline=1`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <FileText size={18} />
                        <span>{attachment.originalName}</span>
                        <small>{formatFileSize(attachment.fileSize)}</small>
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
