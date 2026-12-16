import Link from "next/link";
import { loginAction } from "../actions";

type Props = {
  searchParams: Promise<{ [key: string]: string | undefined }>;
};

export default async function ParentLoginPage({ searchParams }: Props) {
  const params = await searchParams;
  const error = params?.error;

  const getErrorMessage = (code?: string | null) => {
    switch (code) {
      case "missing-fields":
        return "Lütfen e-posta/telefon ve şifre alanlarını doldurun.";
      case "user-not-found":
        return "Kullanıcı bulunamadı. E-posta veya telefon yanlış olabilir.";
      case "wrong-role":
        return "Bu hesap veli rolünde değil. Lütfen doğru rolü seçin.";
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
        <p className="form-subtitle">Veli hesabınızla devam edin</p>

        {message ? (
          <div className="form-error" role="alert" style={{marginBottom: 12, color: "#b00020"}}>
            {message}
          </div>
        ) : null}

        <form action={loginAction} className="form">
          <input type="hidden" name="expectedRole" value="PARENT" />

          <div className="form-group">
            <label className="form-label">E-posta veya Telefon</label>
            <input
              type="text"
              name="identifier"
              placeholder="ornek@mail.com veya 505 123 45 67"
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

          <button type="submit" className="primary-button parent-button">
            Giriş Yap
          </button>

          <p className="auth-switch-text">
             Hesabınız yok mu?{" "}
          <Link href="/login/parent/register" className="auth-switch-link">
             Kayıt ol
          </Link>
          </p>
        </form>
      </div>
    </main>
  );
}
