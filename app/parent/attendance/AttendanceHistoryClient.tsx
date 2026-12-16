"use client";

import { useState } from "react";
import Link from "next/link";
import {
  UserRound,
  ClipboardList,
  MessageCircle,
  CalendarDays,
  Settings,
  ChevronLeft,
  CheckCircle2,
  XCircle,
  Clock,
} from "lucide-react";
import { formatDateStringTR } from "@/lib/dateOnly";

type AttendanceStatus = "PRESENT" | "ABSENT" | "LATE";

type StudentOption = {
  id: string;
  name: string;
  classroomName: string;
};

type HistoryItem = {
  id: string;
  date: string;
  status: AttendanceStatus;
};

type ActiveStudent = {
  id: string;
  name: string;
  classroomName: string;
  stats: {
    totalAbsences: number;
    totalPresent: number;
    totalRecords: number;
  };
  history: HistoryItem[];
};

type AttendanceData = {
  students: StudentOption[];
  activeStudent: ActiveStudent | null;
};

type Props = {
  initialData: AttendanceData;
};

export default function AttendanceHistoryClient({ initialData }: Props) {
  const data = initialData;
  const [filter, setFilter] = useState<"ALL" | "ABSENT">("ALL");

  const activeStudent = data.activeStudent;
  const filteredHistory = activeStudent?.history.filter((h) =>
    filter === "ALL" || h.status === "ABSENT"
  ) || [];

  if (!activeStudent) {
    return (
      <div className="parent-page">
        <div className="empty-state">
          <p>Kayıtlı öğrenci bulunamadı.</p>
        </div>
      </div>
    );
  }

  return (
    <main className="parent-page">
      {/* Header */}
      <section className="parent-hero attendance-hero">
        <div className="hero-top">
          <Link href={`/parent/dashboard?studentId=${activeStudent.id}`} className="hero-icon-button">
            <ChevronLeft size={24} />
          </Link>
          <h1 className="hero-title">Yoklama Geçmişi</h1>
          <div style={{ width: 40 }}></div> {/* spacer */}
        </div>

        <div className="student-card">
          <div className="student-avatar">
            {activeStudent.name.split(" ").map((p) => p[0]).join("").slice(0, 2)}
          </div>
          <div className="student-info-box">
            <h2 className="student-name">
              {activeStudent.name}
            </h2>
            <p className="student-class">{activeStudent.classroomName}</p>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="dashboard-section">
        <div className="stats-grid">
          <div className="stat-card red">
            <div className="stat-icon"><XCircle size={26} /></div>
            <h3 className="stat-value">{activeStudent.stats.totalAbsences} Gün</h3>
            <p className="stat-title">Toplam Devamsızlık</p>
          </div>
          <div className="stat-card green">
            <div className="stat-icon"><CheckCircle2 size={26} /></div>
            <h3 className="stat-value">{activeStudent.stats.totalPresent} Gün</h3>
            <p className="stat-title">Toplam Var</p>
          </div>
        </div>
      </section>

      {/* Filter & List */}
      <section className="dashboard-section">
        <div className="section-head-row">
          <h2 className="section-title">Geçmiş Kayıtlar</h2>
          <div className="filter-buttons">
            <button
              className={`filter-btn ${filter === "ALL" ? "active" : ""}`}
              onClick={() => setFilter("ALL")}
            >
              Tümü
            </button>
            <button
              className={`filter-btn ${filter === "ABSENT" ? "active" : ""}`}
              onClick={() => setFilter("ABSENT")}
            >
              Devamsızlıklar
            </button>
          </div>
        </div>

        <div className="history-list">
          {filteredHistory.length === 0 ? (
            <div className="info-card">
              <p className="info-card-text">Yoklama kaydı bulunmuyor.</p>
            </div>
          ) : (
            filteredHistory.map((item) => (
              <div key={item.id} className="history-item">
                <div className={`status-dot ${item.status === "PRESENT" ? "green" : "red"}`}></div>
                <div className="history-info">
                  <span className="history-date">
                    {formatDateStringTR(item.date, {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                      weekday: "long",
                    })}
                  </span>
                  <span className={`status-text ${item.status === "PRESENT" ? "text-green" : "text-red"}`}>
                    {item.status === "PRESENT" ? "Okulda / Var" : "Okulda Yok"}
                  </span>
                </div>
                <Clock size={16} className="history-icon" />
              </div>
            ))
          )}
        </div>
      </section>

      {/* Navigation */}
      <nav className="bottom-nav">
        <Link href={`/parent/dashboard?studentId=${activeStudent.id}`} className="bottom-nav-item">
          <UserRound size={22} />
          <span>Ana Sayfa</span>
        </Link>
        <Link href={`/parent/homeworks?studentId=${activeStudent.id}`} className="bottom-nav-item">
          <ClipboardList size={22} />
          <span>Ödevler</span>
        </Link>
        <Link href={`/parent/messages?studentId=${activeStudent.id}`} className="bottom-nav-item">
          <MessageCircle size={22} />
          <span>Mesajlar</span>
        </Link>
        <Link href={`/parent/attendance?studentId=${activeStudent.id}`} className="bottom-nav-item active">
          <CalendarDays size={22} />
          <span>Yoklama</span>
        </Link>
        <Link href="/parent/settings" className="bottom-nav-item">
          <Settings size={22} />
          <span>Ayarlar</span>
        </Link>
      </nav>

      <style jsx>{`
        .attendance-hero {
          background: linear-gradient(135deg, #4f46e5, #8b5cf6);
          padding-bottom: 24px;
        }

        .hero-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 24px;
        }

        .student-info-box {
          flex: 1;
        }

        .student-name {
          display: flex;
          align-items: center;
          color: white;
          margin: 0;
          font-size: 20px;
        }

        .student-selector {
          background: white;
          border-radius: 12px;
          margin-top: 12px;
          overflow: hidden;
          box-shadow: 0 4px 12px rgba(0,0,0,0.1);
        }

        .selector-item {
          display: block;
          width: 100%;
          padding: 14px 18px;
          text-align: left;
          background: none;
          border: none;
          border-bottom: 1px solid #f1f5f9;
          font-weight: 600;
          color: #1f2937;
        }

        .selector-item.active {
          color: #4f46e5;
          background: #f8fafc;
        }

        .filter-buttons {
          display: flex;
          gap: 8px;
        }

        .filter-btn {
          padding: 6px 14px;
          border-radius: 20px;
          border: 1px solid #e2e8f0;
          background: white;
          font-size: 13px;
          font-weight: 600;
          color: #64748b;
        }

        .filter-btn.active {
          background: #4f46e5;
          color: white;
          border-color: #4f46e5;
        }

        .history-list {
          display: grid;
          gap: 12px;
        }

        .history-item {
          background: white;
          padding: 16px;
          border-radius: 12px;
          display: flex;
          align-items: center;
          gap: 14px;
          box-shadow: 0 2px 6px rgba(0,0,0,0.02);
        }

        .status-dot {
          width: 10px;
          height: 10px;
          border-radius: 50%;
        }

        .status-dot.green { background: #10b981; shadow: 0 0 8px #10b98144; }
        .status-dot.red { background: #ef4444; shadow: 0 0 8px #ef444444; }

        .history-info {
          flex: 1;
          display: flex;
          flex-direction: column;
        }

        .history-date {
          font-size: 15px;
          font-weight: 700;
          color: #1f2937;
        }

        .status-text {
          font-size: 13px;
          font-weight: 600;
          margin-top: 2px;
        }

        .text-green { color: #10b981; }
        .text-red { color: #ef4444; }

        .history-icon {
          color: #cbd5e1;
        }
      `}</style>
    </main>
  );
}
