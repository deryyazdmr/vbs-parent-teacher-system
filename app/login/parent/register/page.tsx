import ParentRegisterForm from "./ParentRegisterForm";
import { normalizeJoinCode } from "@/lib/classroom-format";

const errorMessages: Record<string, string> = {
  "missing-fields": "Ad soyad, telefon, öğrenci adı, sınıf kodu ve şifre alanlarını doldurun.",
  "weak-password": "Şifre en az 6 karakter olmalı.",
  "class-not-found": "Bu sınıf koduyla kayıtlı bir sınıf bulunamadı.",
  "phone-exists": "Bu telefonla kayıtlı bir veli hesabı zaten var.",
  "user-not-found": "Bu telefonla kayıtlı hesap aktif değil. Okul yönetimiyle iletişime geçin.",
  "invalid-password": "Bu telefonla kayıtlı veli hesabının şifresi hatalı.",
  "too-many-students": "Bir veli en fazla 4 öğrenciye sahip olabilir.",
};

type ParentRegisterPageProps = {
  searchParams?: Promise<{
    error?: string;
    classCode?: string;
  }>;
};

export default async function ParentRegisterPage({
  searchParams,
}: ParentRegisterPageProps) {
  const params = await searchParams;
  const error = params?.error;
  const initialClassCode = normalizeJoinCode(params?.classCode ?? "");
  const errorMessage = error ? errorMessages[error] : null;

  return (
    <ParentRegisterForm
      errorMessage={errorMessage}
      initialClassCode={initialClassCode}
    />
  );
}
