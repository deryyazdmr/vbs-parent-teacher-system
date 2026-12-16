"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { logout, requireAuth } from "@/lib/auth";
import { db } from "@/lib/db";

export type ParentPasswordActionState = {
  ok: boolean;
  message: string;
};

export async function parentLogoutAction() {
  await logout();
  redirect("/login");
}

export async function changeParentPasswordAction(
  _previousState: ParentPasswordActionState,
  formData: FormData
): Promise<ParentPasswordActionState> {
  const user = await requireAuth("PARENT");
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

  return { ok: true, message: "Şifre başarıyla değiştirildi." };
}
