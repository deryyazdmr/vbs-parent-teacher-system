import Link from "next/link";
import { registerTeacherAction } from "../../actions";

const errorMessages: Record<string, string> = {
  "missing-fields": "Ad soyad, e-posta ve şifre alanlarını doldurun.",
  "weak-password": "Şifre en az 6 karakter olmalı.",
  "email-exists": "Bu e-posta ile kayıtlı bir hesap zaten var.",
  "server-error": "Kayıt sırasında bir sorun oluştu. Tekrar deneyin.",
};

type TeacherRegisterPageProps = {
  searchParams?: Promise<{
    error?: string;
  }>;
};

export default async function TeacherRegisterPage({
  searchParams,
}: TeacherRegisterPageProps) {
  const error = (await searchParams)?.error;
  const errorMessage = error ? errorMessages[error] : null;

  return (
    <main className="page-container">
      <div className="form-card">
        <h1 className="form-title">Kayıt Ol</h1>
        <p className="form-subtitle">Öğretmen hesabı oluşturun</p>

        {errorMessage && <p className="form-error">{errorMessage}</p>}

        <form action={registerTeacherAction} className="form">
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
            <label className="form-label">E-posta</label>
            <input
              type="email"
              name="email"
              placeholder="ornek@mail.com"
              className="form-input"
            />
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

          <button type="submit" className="primary-button teacher-button">
            Kayıt Ol
          </button>

          <p className="auth-switch-text">
            Zaten hesabınız var mı?{" "}
            <Link href="/login/teacher" className="auth-switch-link">
              Giriş yap
            </Link>
          </p>
        </form>
      </div>
    </main>
  );
}
