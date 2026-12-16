"use client";

import React from "react";
import { useSearchParams } from "next/navigation";

type Props = {
  initialError?: string | null;
};

export default function ErrorBanner({ initialError = null }: Props) {
  const searchParams = useSearchParams();
  const paramError = searchParams?.get("error") ?? null;
  const code = paramError ?? initialError ?? null;

  const getErrorMessage = (code?: string | null) => {
    switch (code) {
      case "missing-fields":
        return "Lütfen e-posta/telefon ve şifre alanlarını doldurun.";
      case "user-not-found":
        return "Kullanıcı bulunamadı. E-posta veya telefon yanlış olabilir.";
      case "wrong-role":
        return "Bu hesap doğru rolde değil. Lütfen doğru rolü seçin.";
      case "invalid-password":
        return "Şifre yanlış. Lütfen şifrenizi kontrol edin.";
      default:
        return null;
    }
  };

  const message = getErrorMessage(code);

  if (!message) return null;

  return (
    <div
      className="form-error"
      role="alert"
      style={{ marginBottom: 12, color: "#b00020" }}
    >
      {message}
    </div>
  );
}
