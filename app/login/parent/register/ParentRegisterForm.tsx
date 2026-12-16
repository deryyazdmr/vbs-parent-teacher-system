"use client";

import { useState } from "react";
import Link from "next/link";
import QrScanner from "@/components/QrScanner";
import { normalizeJoinCode } from "@/lib/classroom-format";
import { registerParentAction } from "../../actions";

type ParentRegisterFormProps = {
  errorMessage: string | null;
  initialClassCode: string;
};

export default function ParentRegisterForm({
  errorMessage,
  initialClassCode,
}: ParentRegisterFormProps) {
  const [classCode, setClassCode] = useState(initialClassCode);
  const [showScanner, setShowScanner] = useState(false);

  const handleScannedValue = (value: string) => {
    const normalizedValue = value.trim();

    try {
      const parsedUrl = new URL(normalizedValue);
      const queryClassCode = parsedUrl.searchParams.get("classCode");
      const lastSegment = parsedUrl.pathname.split("/").filter(Boolean).at(-1);
      const extractedCode = queryClassCode || lastSegment || normalizedValue;

      setClassCode(normalizeJoinCode(extractedCode));
    } catch {
      setClassCode(normalizeJoinCode(normalizedValue));
    }

    setShowScanner(false);
  };

  return (
    <main className="page-container">
      <div className="form-card">
        <h1 className="form-title">Kayıt Ol</h1>
        <p className="form-subtitle">Veli hesabı oluşturun</p>

        {errorMessage && <p className="form-error">{errorMessage}</p>}

        <form action={registerParentAction} className="form">
          <div className="form-group">
            <label className="form-label">Ad Soyad</label>
            <input
              type="text"
              name="name"
              placeholder="Adınızı ve soyadınızı girin"
              className="form-input"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Telefon</label>
            <input
              type="tel"
              name="phone"
              placeholder="örnek: 505 123 45 67"
              className="form-input"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Öğrenci Adı</label>
            <input
              type="text"
              name="studentName"
              placeholder="Öğrencinin adını girin"
              className="form-input"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Sınıf Kodu</label>
            <input
              type="text"
              name="classCode"
              placeholder="Öğretmenin verdiği kodu girin"
              className="form-input"
              value={classCode}
              onChange={(event) => setClassCode(normalizeJoinCode(event.target.value))}
            />
            <button
              type="button"
              className="secondary-button"
              onClick={() => setShowScanner((current) => !current)}
            >
              QR Kod Tara
            </button>
            {showScanner && (
              <QrScanner
                onScan={handleScannedValue}
                onClose={() => setShowScanner(false)}
              />
            )}
          </div>

          <div className="form-group">
            <label className="form-label">Şifre</label>
            <input
              type="password"
              name="password"
              placeholder="Şifrenizi belirleyin"
              className="form-input"
            />
          </div>

          <button type="submit" className="primary-button parent-button">
            Kayıt Ol
          </button>

          <p className="auth-switch-text">
            Zaten hesabınız var mı?{" "}
            <Link href="/login/parent" className="auth-switch-link">
              Giriş yap
            </Link>
          </p>
        </form>
      </div>
    </main>
  );
}
