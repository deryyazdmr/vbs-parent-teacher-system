import Link from "next/link";
import { GraduationCap, Users, ArrowRight } from "lucide-react";

export default function LoginRolePage() {
  return (
    <main className="page-container">
      <div className="login-wrapper">
        <div className="login-header">
          <h1 className="login-title">Hoş Geldiniz!</h1>
          <p className="login-subtitle">Lütfen devam etmek için giriş türünü seçiniz.</p>
        </div>

        <div className="role-grid">
          <Link href="/login/teacher" className="role-card">
            <div className="role-card-top teacher-card-top">
              <GraduationCap size={64} />
            </div>
            <div className="role-card-bottom">
              <h2 className="role-card-title">Öğretmen Girişi</h2>
              <p className="role-card-text">
                Sınıflarınızı yönetin, ödev takibi yapın ve devamsızlıkları sisteme işleyin.
              </p>
              <div className="role-card-action">
                Giriş Yap <ArrowRight size={18} />
              </div>
            </div>
          </Link>

          <Link href="/login/parent" className="role-card">
            <div className="role-card-top parent-card-top">
              <Users size={64} />
            </div>
            <div className="role-card-bottom">
              <h2 className="role-card-title">Veli Girişi</h2>
              <p className="role-card-text">
                Öğrencinizin durumunu, ödevlerini ve devamsızlık bilgisini anlık takip edin.
              </p>
              <div className="role-card-action">
                Giriş Yap <ArrowRight size={18} />
              </div>
            </div>
          </Link>
        </div>
      </div>
    </main>
  );
}
