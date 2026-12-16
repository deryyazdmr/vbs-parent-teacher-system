"use client";

import { useActionState, useEffect, useState } from "react";
import { Bell, ChevronRight, Moon, Shield, User, X } from "lucide-react";
import DarkModeToggle from "@/components/DarkModeToggle";
import {
  changeParentPasswordAction,
  type ParentPasswordActionState,
} from "./actions";

type ParentSettingsControlsProps = {
  parentName: string;
  parentEmail: string;
  studentSummary: string;
};

const initialPasswordState: ParentPasswordActionState = {
  ok: false,
  message: "",
};

function getStoredBoolean(key: string, fallback: boolean) {
  if (typeof window === "undefined") return fallback;
  const value = localStorage.getItem(key);
  if (value === null) return fallback;
  return value === "true";
}

export default function ParentSettingsControls({
  parentName,
  parentEmail,
  studentSummary,
}: ParentSettingsControlsProps) {
  const [notificationsEnabled, setNotificationsEnabled] = useState(() =>
    getStoredBoolean("parent-settings-notifications", true)
  );

  const [dialog, setDialog] = useState<"profile" | "password" | null>(null);
  const [passwordState, passwordFormAction, isPasswordPending] = useActionState(
    changeParentPasswordAction,
    initialPasswordState
  );

  useEffect(() => {
    localStorage.setItem("parent-settings-notifications", String(notificationsEnabled));
  }, [notificationsEnabled]);



  return (
    <>
      <section className="settings-group">
        <h2>Hesap</h2>
        <div className="settings-card">
          <button type="button" className="settings-row" onClick={() => setDialog("profile")}>
            <span className="settings-row-icon">
              <User size={20} />
            </span>
            <strong>Profil Bilgileri</strong>
            <em>{parentName}</em>
            <ChevronRight size={20} />
          </button>
          <div className="settings-row">
            <span className="settings-row-icon">
              <Moon size={20} />
            </span>
            <strong>Koyu Mod</strong>
            <DarkModeToggle />
          </div>
        </div>
      </section>

      <section className="settings-group">
        <h2>Bildirimler</h2>
        <div className="settings-card">
          <div className="settings-row">
            <span className="settings-row-icon">
              <Bell size={20} />
            </span>
            <strong>Bildirim Ayarları</strong>
            <button
              type="button"
              className={`settings-toggle-button ${notificationsEnabled ? "active" : ""}`}
              role="switch"
              aria-checked={notificationsEnabled}
              aria-label="Bildirimleri değiştir"
              onClick={() => setNotificationsEnabled((current) => !current)}
            >
              <span />
            </button>
          </div>
        </div>
      </section>

      <section className="settings-group">
        <h2>Güvenlik</h2>
        <div className="settings-card">
          <button type="button" className="settings-row" onClick={() => setDialog("password")}>
            <span className="settings-row-icon">
              <Shield size={20} />
            </span>
            <strong>Şifre Değiştir</strong>
            <ChevronRight size={20} />
          </button>

        </div>
      </section>

      {dialog && (
        <div className="settings-dialog-backdrop" onClick={() => setDialog(null)}>
          <section
            className="settings-dialog"
            role="dialog"
            aria-modal="true"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className="settings-dialog-close"
              aria-label="Kapat"
              onClick={() => setDialog(null)}
            >
              <X size={20} />
            </button>

            {dialog === "profile" && (
              <>
                <h2>Profil Bilgileri</h2>
                <div className="settings-profile-details">
                  <span>Ad Soyad</span>
                  <strong>{parentName}</strong>
                  <span>E-posta</span>
                  <strong>{parentEmail}</strong>
                  <span>Öğrenci</span>
                  <strong>{studentSummary}</strong>
                </div>
              </>
            )}

            {dialog === "password" && (
              <>
                <h2>Şifre Değiştir</h2>
                <form action={passwordFormAction} className="settings-password-form">
                  <label>
                    <span>Mevcut Şifre</span>
                    <input name="currentPassword" type="password" />
                  </label>
                  <label>
                    <span>Yeni Şifre</span>
                    <input name="newPassword" type="password" />
                  </label>
                  <label>
                    <span>Yeni Şifre Tekrar</span>
                    <input name="confirmPassword" type="password" />
                  </label>
                  {passwordState.message && (
                    <p
                      className={`settings-action-message ${
                        passwordState.ok ? "success" : "error"
                      }`}
                      role="status"
                    >
                      {passwordState.message}
                    </p>
                  )}
                  <button
                    type="submit"
                    className="settings-dialog-primary parent-settings-primary"
                    disabled={isPasswordPending}
                  >
                    {isPasswordPending ? "Kaydediliyor..." : "Şifreyi Güncelle"}
                  </button>
                </form>
              </>
            )}
          </section>
        </div>
      )}
    </>
  );
}
