"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { logout, requireAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import { toDisplayName } from "@/lib/format";
import {
  normalizeTeacherMessageSettings,
  type TeacherMessageMode,
} from "@/lib/services/message-settings";

export type PasswordActionState = {
  ok: boolean;
  message: string;
};

export type ProfileActionState = {
  ok: boolean;
  message: string;
};

export type MessageSettingsActionState = {
  ok: boolean;
  message: string;
};

export async function logoutAction() {
  await logout();
  redirect("/login");
}

export async function updateTeacherProfileAction(
  _previousState: ProfileActionState,
  formData: FormData
): Promise<ProfileActionState> {
  const user = await requireAuth("TEACHER");
  const name = toDisplayName(String(formData.get("name") || ""));
  const email = String(formData.get("email") || "").trim().toLowerCase();

  if (!name || !email) {
    return { ok: false, message: "Ad soyad ve e-posta alanları zorunlu." };
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, message: "Geçerli bir e-posta adresi girin." };
  }

  const existingUser = await db.query<{ id: number }>(
    `SELECT "id" FROM "User"
     WHERE lower("email") = lower($1) AND "id" <> $2
     LIMIT 1`,
    [email, user.id]
  );

  if (existingUser.rows.length > 0) {
    return { ok: false, message: "Bu e-posta başka bir kullanıcıda kayıtlı." };
  }

  await db.query(`UPDATE "User" SET "name" = $1, "email" = $2 WHERE "id" = $3`, [
    name,
    email,
    user.id,
  ]);

  await db.query(
    `UPDATE "Teacher"
     SET "name" = $1, "email" = $2
     WHERE "userId" = $3`,
    [name, email, user.id]
  );

  return { ok: true, message: "Profil bilgileri güncellendi." };
}

export async function updateTeacherMessageSettingsAction(
  _previousState: MessageSettingsActionState,
  formData: FormData
): Promise<MessageSettingsActionState> {
  const user = await requireAuth("TEACHER");
  const settings = normalizeTeacherMessageSettings({
    mode: String(formData.get("messageMode") || "window") as TeacherMessageMode,
    start: String(formData.get("messageStart") || "08:00"),
    end: String(formData.get("messageEnd") || "21:00"),
  });

  if (settings.mode === "window" && settings.start === settings.end) {
    return {
      ok: false,
      message: "Saat aralığı için başlangıç ve bitiş farklı olmalı.",
    };
  }

  await db.query(
    `UPDATE "Teacher"
     SET "messageMode" = $1, "messageStart" = $2, "messageEnd" = $3
     WHERE "userId" = $4`,
    [settings.mode, settings.start, settings.end, user.id]
  );

  return { ok: true, message: "Mesaj saatleri güncellendi." };
}

export async function changePasswordAction(
  _previousState: PasswordActionState,
  formData: FormData
): Promise<PasswordActionState> {
  const user = await requireAuth("TEACHER");
  const currentPassword = String(formData.get("currentPassword") || "");
  const newPassword = String(formData.get("newPassword") || "");
  const confirmPassword = String(formData.get("confirmPassword") || "");

  if (!currentPassword || !newPassword || !confirmPassword) {
    return { ok: false, message: "Tüm şifre alanlarını doldurun." };
  }

  if (newPassword.length < 6) {
    return { ok: false, message: "Yeni şifre en az 6 karakter olmalı." };
  }

  if (newPassword !== confirmPassword) {
    return { ok: false, message: "Yeni şifreler eşleşmiyor." };
  }

  const result = await db.query<{ passwordHash: string }>(
    `SELECT "passwordHash" FROM "User" WHERE "id" = $1 LIMIT 1`,
    [user.id]
  );

  const passwordHash = result.rows[0]?.passwordHash;
  const isCurrentPasswordValid = passwordHash
    ? await bcrypt.compare(currentPassword, passwordHash)
    : false;

  if (!isCurrentPasswordValid) {
    return { ok: false, message: "Mevcut şifre hatalı." };
  }

  const nextHash = await bcrypt.hash(newPassword, 10);

  await db.query(`UPDATE "User" SET "passwordHash" = $1 WHERE "id" = $2`, [
    nextHash,
    user.id,
  ]);

  await db.query(
    `UPDATE "Teacher"
     SET "passwordHash" = $1
     WHERE "userId" = $2`,
    [nextHash, user.id]
  );

  return { ok: true, message: "Şifre başarıyla değiştirildi." };
}
