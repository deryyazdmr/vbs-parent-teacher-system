"use client";

import { useActionState, useEffect, useState } from "react";
import { Bell, ChevronRight, Clock, Moon, Shield, User, X } from "lucide-react";
import DarkModeToggle from "@/components/DarkModeToggle";
import {
  changePasswordAction,
  updateTeacherMessageSettingsAction,
  updateTeacherProfileAction,
  type MessageSettingsActionState,
  type PasswordActionState,
  type ProfileActionState,
} from "./actions";

type SettingsControlsProps = {
  teacherName: string;
  teacherEmail: string;
  className: string;
  messageMode: "window" | "always" | "closed";
  messageStart: string;
  messageEnd: string;
};

const initialPasswordState: PasswordActionState = {
  ok: false,
  message: "",
};

const initialProfileState: ProfileActionState = {
  ok: false,
  message: "",
};

const initialMessageSettingsState: MessageSettingsActionState = {
  ok: false,
  message: "",
};

function getStoredValue(key: string, fallback: string) {
  if (typeof window === "undefined") return fallback;
  return localStorage.getItem(key) ?? fallback;
}

function getStoredBoolean(key: string, fallback: boolean) {
  if (typeof window === "undefined") return fallback;
  const value = localStorage.getItem(key);
  if (value === null) return fallback;
  return value === "true";
}

export default function SettingsControls({
  teacherName,
  teacherEmail,
  className,
  messageMode: initialMessageMode,
  messageStart: initialMessageStart,
  messageEnd: initialMessageEnd,
}: SettingsControlsProps) {
  const [notificationsEnabled, setNotificationsEnabled] = useState(() =>
    getStoredBoolean("settings-notifications", true)
  );

  const [messageStart, setMessageStart] = useState(() =>
    getStoredValue("settings-message-start", initialMessageStart)
  );
  const [messageEnd, setMessageEnd] = useState(() =>
    getStoredValue("settings-message-end", initialMessageEnd)
  );
  const [messageMode, setMessageMode] = useState<"window" | "always" | "closed">(
    () => {
      const stored = getStoredValue("settings-message-mode", initialMessageMode);
      return stored === "always" || stored === "closed" || stored === "window"
        ? stored
        : initialMessageMode;
    }
  );
  const [dialog, setDialog] = useState<"profile" | "hours" | "password" | null>(null);
  const [profileState, profileFormAction, isProfilePending] = useActionState(
    updateTeacherProfileAction,
    initialProfileState
  );
  const [messageSettingsState, messageSettingsFormAction, isMessageSettingsPending] =
    useActionState(updateTeacherMessageSettingsAction, initialMessageSettingsState);
  const [passwordState, passwordFormAction, isPasswordPending] = useActionState(
    changePasswordAction,
    initialPasswordState
  );

  useEffect(() => {
    localStorage.setItem("settings-notifications", String(notificationsEnabled));
  }, [notificationsEnabled]);



  useEffect(() => {
    localStorage.setItem("settings-message-mode", messageMode);
    localStorage.setItem("settings-message-start", messageStart);
    localStorage.setItem("settings-message-end", messageEnd);
  }, [messageMode, messageStart, messageEnd]);

  useEffect(() => {
    if (profileState.ok) {
      const timeout = window.setTimeout(() => window.location.reload(), 600);
      return () => window.clearTimeout(timeout);
    }
  }, [profileState.ok]);

  return (
    <>
      <section className="settings-group">
        <h2>Hesap</h2>
        <div className="settings-card">
          <button
            type="button"
            className="settings-row"
            onClick={() => setDialog("profile")}
          >
            <span className="settings-row-icon">
              <User size={20} />
            </span>
            <strong>Profil Bilgileri</strong>
            <em>{teacherName}</em>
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
              className={`settings-toggle-button ${
                notificationsEnabled ? "active" : ""
              }`}
              role="switch"
              aria-checked={notificationsEnabled}
              aria-label="Bildirimleri değiştir"
              onClick={() => setNotificationsEnabled((current) => !current)}
            >
              <span />
            </button>
          </div>
          <button
            type="button"
            className="settings-row"
            onClick={() => setDialog("hours")}
          >
            <span className="settings-row-icon">
              <Clock size={20} />
            </span>
            <strong>Mesaj Saatleri</strong>
            <em suppressHydrationWarning>
              {messageMode === "always"
                ? "Her saat açık"
                : messageMode === "closed"
                  ? "Mesajlar kapalı"
                  : `${messageStart} - ${messageEnd}`}
            </em>
            <ChevronRight size={20} />
          </button>
        </div>
      </section>

      <section className="settings-group">
        <h2>Güvenlik</h2>
        <div className="settings-card">
          <button
            type="button"
            className="settings-row"
            onClick={() => setDialog("password")}
          >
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
                <form action={profileFormAction} className="settings-password-form">
                  <label>
                    <span>Ad Soyad</span>
                    <input name="name" defaultValue={teacherName} />
                  </label>
                  <label>
                    <span>E-posta</span>
                    <input name="email" type="email" defaultValue={teacherEmail} />
                  </label>
                  <label>
                    <span>Sınıf</span>
                    <input value={className} readOnly />
                  </label>

                  {profileState.message && (
                    <p
                      className={`settings-action-message ${
                        profileState.ok ? "success" : "error"
                      }`}
                      role="status"
                    >
                      {profileState.message}
                    </p>
                  )}

                  <button
                    type="submit"
                    className="settings-dialog-primary"
                    disabled={isProfilePending}
                  >
                    {isProfilePending ? "Kaydediliyor..." : "Profili Güncelle"}
                  </button>
                </form>
              </>
            )}

            {dialog === "hours" && (
              <>
                <h2>Mesaj Saatleri</h2>
                <form action={messageSettingsFormAction} className="settings-password-form">
                  <div className="settings-choice-list">
                    {[
                      {
                        value: "window",
                        label: "Saat aralığı",
                        hint: "Veliler sadece seçtiğiniz saatler içinde yazabilir.",
                      },
                      {
                        value: "always",
                        label: "Her saat açık",
                        hint: "Veliler günün her saatinde mesaj gönderebilir.",
                      },
                      {
                        value: "closed",
                        label: "Mesajları kapat",
                        hint: "Veliler yeni mesaj gönderemez.",
                      },
                    ].map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        className={messageMode === option.value ? "active" : ""}
                        onClick={() =>
                          setMessageMode(option.value as "window" | "always" | "closed")
                        }
                      >
                        <strong>{option.label}</strong>
                        <span>{option.hint}</span>
                      </button>
                    ))}
                  </div>

                  <input type="hidden" name="messageMode" value={messageMode} />

                  <div className="settings-time-grid">
                    <label>
                      <span>Başlangıç</span>
                      <input
                        name="messageStart"
                        type="time"
                        value={messageStart}
                        disabled={messageMode !== "window"}
                        onChange={(event) => setMessageStart(event.target.value)}
                      />
                    </label>
                    <label>
                      <span>Bitiş</span>
                      <input
                        name="messageEnd"
                        type="time"
                        value={messageEnd}
                        disabled={messageMode !== "window"}
                        onChange={(event) => setMessageEnd(event.target.value)}
                      />
                    </label>
                  </div>

                  {messageSettingsState.message && (
                    <p
                      className={`settings-action-message ${
                        messageSettingsState.ok ? "success" : "error"
                      }`}
                      role="status"
                    >
                      {messageSettingsState.message}
                    </p>
                  )}

                  <button
                    type="submit"
                    className="settings-dialog-primary"
                    disabled={isMessageSettingsPending}
                  >
                    {isMessageSettingsPending ? "Kaydediliyor..." : "Kaydet"}
                  </button>
                </form>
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
                    className="settings-dialog-primary"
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
