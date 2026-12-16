import Link from "next/link";
import React from "react";
import { loginAction } from "../actions";
import ErrorBanner from "@/components/ErrorBanner";

type Props = {
  searchParams: Promise<{ [key: string]: string | undefined }>;
};

export default async function TeacherLoginPage({ searchParams }: Props) {
  const params = await searchParams;
  const error = params?.error;

  const getErrorMessage = (code?: string | null) => {
    switch (code) {
      case "missing-fields":
        return "Lütfen e-posta/telefon ve şifre alanlarını doldurun.";
      case "user-not-found":
        return "Kullanıcı bulunamadı. E-posta veya telefon yanlış olabilir.";
      case "wrong-role":
        return "Bu hesap öğretmen rolünde değil. Lütfen doğru rolü seçin.";
      case "invalid-password":
        return "Şifre yanlış. Lütfen şifrenizi kontrol edin.";
      default:
        return null;
    }
  };

  const message = getErrorMessage(error ?? null);

  return (
    <main className="page-container">
      <div className="form-card">
        <h1 className="form-title">Giriş Yap</h1>
        <p className="form-subtitle">Öğretmen hesabınızla devam edin</p>

        <React.Suspense fallback={null}>
          <ErrorBanner initialError={message ?? null} />
        </React.Suspense>

        <form action={loginAction} className="form">
          <input type="hidden" name="expectedRole" value="TEACHER" />

          <div className="form-group">
            <label className="form-label">E-posta</label>
            <input
              type="email"
              name="identifier"
              placeholder="ornek@mail.com"
              className="form-input"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Şifre</label>
            <input
              type="password"
              name="password"
              placeholder="Şifrenizi girin"
              className="form-input"
            />
          </div>

          <button type="submit" className="primary-button teacher-button">
            Giriş Yap
          </button>
          <p className="auth-switch-text">
            Hesabınız yok mu?{" "}
          <Link href="/login/teacher/register" className="auth-switch-link">
             Kayıt ol
          </Link>
          </p>
        </form>
      </div>
    </main>
  );
}
