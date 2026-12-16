"use client";

import Link from "next/link";
import QRCode from "react-qr-code";
import { useState } from "react";
import { Check, Copy, LogOut, RefreshCw, Trash2, X } from "lucide-react";
import {
  formatCompactClassroomName,
  formatDisplayJoinCode,
} from "@/lib/classroom-format";
import {
  createClassroomAction,
  deleteClassroomAction,
  logoutTeacherAction,
  regenerateClassroomCodeAction,
} from "./actions";

type Classroom = {
  name: string;
  code: string;
};

type TeacherDashboardClientProps = {
  classrooms: Classroom[];
  baseUrl: string;
};

type SelectedQr = {
  className: string;
  code: string;
  joinUrl: string;
};

export default function TeacherDashboardClient({
  classrooms,
  baseUrl,
}: TeacherDashboardClientProps) {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [selectedQr, setSelectedQr] = useState<SelectedQr | null>(null);

  const copyClassCode = async (code: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(code);
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = code;
        textarea.setAttribute("readonly", "");
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
      }

      setCopiedCode(code);
      window.setTimeout(() => {
        setCopiedCode((current) => (current === code ? null : current));
      }, 1800);
    } catch (error) {
      console.error("Sınıf kodu kopyalanamadı:", error);
    }
  };

  const confirmDeleteClassroom = (classroomName: string) => {
    return window.confirm(
      `${classroomName} sınıfı silinsin mi? Bu işlem sınıfın ödev, yoklama, duyuru ve menü kayıtlarını kaldırır.`
    );
  };

  return (
    <main className="dashboard-page">
      <section className="dashboard-hero teacher-dashboard-hero">
        <div>
          <p className="dashboard-eyebrow">Öğretmen Paneli</p>
          <h1 className="dashboard-title">Sınıfını oluştur</h1>
          <p className="dashboard-subtitle">
            Veliler bu sınıf kodunu kullanarak öğrencinin sınıfına katılır.
          </p>
        </div>
        <form action={logoutTeacherAction}>
          <button type="submit" className="dashboard-logout-button">
            <LogOut size={18} />
            <span>Çıkış Yap</span>
          </button>
        </form>
      </section>

      <section className="dashboard-grid">
        <form action={createClassroomAction} className="dashboard-card">
          <h2 className="dashboard-card-title">Yeni Sınıf</h2>
          <p className="dashboard-card-text">
            Sınıf adını dilediğiniz formatta girin (Örn: 3A).
          </p>

          <div className="form-group">
            <label className="form-label">Sınıf Adı</label>
            <input
              type="text"
              name="className"
              placeholder="Örnek: 3A"
              className="form-input"
            />
          </div>

          <button type="submit" className="primary-button teacher-button">
            Sınıf Oluştur
          </button>
        </form>

        <div className="dashboard-card">
          <h2 className="dashboard-card-title">Sınıf Kodları</h2>
          <p className="dashboard-card-text">
            Oluşturduğun kodu veliye gönder. Veli kayıt olurken bu kodu yazar.
          </p>

          <div className="classroom-list">
            {classrooms.length === 0 ? (
              <p className="empty-state">Henüz sınıf oluşturulmadı.</p>
            ) : (
              classrooms.map((classroom) => {
                const joinUrl = `${baseUrl}/login/parent/register?classCode=${encodeURIComponent(classroom.code)}`;
                const displayCode = formatDisplayJoinCode(classroom.code);

                return (
                  <div className="classroom-item" key={classroom.code}>
                    <div className="classroom-info">
                      <h3 className="classroom-name">{classroom.name}</h3>
                      <p className="classroom-helper">Veli katılım kodu</p>
                      <div className="classroom-code-row">
                        <strong className="classroom-code">{displayCode}</strong>
                        <button
                          type="button"
                          className={`classroom-copy-button ${copiedCode === displayCode ? "copied" : ""
                            }`}
                          onClick={() => copyClassCode(displayCode)}
                          aria-label={`${displayCode} kodunu kopyala`}
                        >
                          {copiedCode === displayCode ? <Check size={17} /> : <Copy size={17} />}
                          <span>{copiedCode === displayCode ? "Kopyalandı" : "Kopyala"}</span>
                        </button>
                      </div>
                      <div className="classroom-actions">
                        <form action={regenerateClassroomCodeAction}>
                          <input type="hidden" name="classCode" value={classroom.code} />
                          <button type="submit" className="classroom-action-button">
                            <RefreshCw size={16} />
                            <span>QR Yenile</span>
                          </button>
                        </form>
                        <form
                          action={deleteClassroomAction}
                          onSubmit={(event) => {
                            if (!confirmDeleteClassroom(classroom.name)) {
                              event.preventDefault();
                            }
                          }}
                        >
                          <input type="hidden" name="classCode" value={classroom.code} />
                          <button type="submit" className="classroom-action-button danger">
                            <Trash2 size={16} />
                            <span>Sil</span>
                          </button>
                        </form>
                      </div>
                    </div>

                    <button
                      type="button"
                      className="classroom-qr"
                      aria-label={`${classroom.name} QR kodunu büyüt`}
                      onClick={() =>
                        setSelectedQr({
                          className: classroom.name,
                          code: classroom.code,
                          joinUrl,
                        })
                      }
                    >
                      <QRCode value={joinUrl} size={96} />
                      <span>QR ile katıl</span>
                    </button>
                    <Link
                      href={`/teacher/classes/${classroom.code}`}
                      className="secondary-link-button"
                    >
                      Sınıfa Git
                    </Link>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </section>

      {selectedQr && (
        <div className="class-qr-modal-backdrop" onClick={() => setSelectedQr(null)}>
          <section
            className="class-qr-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="dashboard-class-qr-title"
            onClick={(event) => event.stopPropagation()}
          >
            <header>
              <div>
                <h2 id="dashboard-class-qr-title">Sınıf Katılım QR</h2>
                <p>{formatCompactClassroomName(selectedQr.className)}</p>
              </div>
              <button type="button" aria-label="Kapat" onClick={() => setSelectedQr(null)}>
                <X size={22} />
              </button>
            </header>

            <div className="class-qr-code-box">
              <QRCode value={selectedQr.joinUrl} size={220} />
            </div>

            <div className="class-qr-code-text">
              <span>Sınıf Kodu</span>
              <strong>{formatDisplayJoinCode(selectedQr.code)}</strong>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
