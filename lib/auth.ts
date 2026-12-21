import "dotenv/config";
import crypto from "crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { toDisplayName } from "@/lib/format";

const SESSION_COOKIE_NAME = "vbs_session";

type SessionCookieStore = Awaited<ReturnType<typeof cookies>>;

/**
 * Cookies can only be mutated in a Server Action or Route Handler; calling
 * delete() while a Server Component renders throws. The session row is always
 * removed from the database first, so a failed cookie delete is harmless: the
 * next lookup finds no session and still returns null.
 */
function clearSessionCookie(cookieStore: SessionCookieStore) {
  try {
    cookieStore.delete(SESSION_COOKIE_NAME);
  } catch {
    // Read-only cookie store (Server Component render) - nothing to clean up.
  }
}

export async function createSession(userId: string) {
  const token = crypto.randomUUID() + crypto.randomBytes(24).toString("hex");
  const sessionId = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 7); // 7 gün

  await db.query(
    `INSERT INTO "Session" ("id", "token", "userId", "expiresAt", "createdAt")
     VALUES ($1, $2, $3, $4, NOW())`,
    [sessionId, token, userId, expiresAt]
  );

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    expires: expiresAt,
    path: "/",
  });
}

export async function getCurrentUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!token) return null;

  const result = await db.query(
    `SELECT s."id" as "sessionId", s."expiresAt",
            u."id", u."name", u."email", u."phone", u."role", u."isActive", u."schoolId", u."createdAt"
     FROM "Session" s
     JOIN "User" u ON u."id" = s."userId"
     WHERE s."token" = $1`,
    [token]
  );

  if (result.rows.length === 0) return null;

  const row = result.rows[0];

  if (new Date(row.expiresAt) < new Date()) {
    await db.query(`DELETE FROM "Session" WHERE "token" = $1`, [token]);
    clearSessionCookie(cookieStore);
    return null;
  }

  // Deactivated accounts must not keep a usable session.
  if (!row.isActive) {
    await db.query(`DELETE FROM "Session" WHERE "token" = $1`, [token]);
    clearSessionCookie(cookieStore);
    return null;
  }

  return {
    id: row.id,
    name: toDisplayName(row.name),
    email: row.email,
    phone: row.phone,
    role: row.role,
    isActive: row.isActive,
    schoolId: row.schoolId,
    createdAt: row.createdAt,
  };
}

export async function requireAuth(role?: "PARENT" | "TEACHER" | "ADMIN") {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  if (role && user.role !== role) {
    redirect("/login");
  }

  return user;
}

export async function logout() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (token) {
    await db.query(`DELETE FROM "Session" WHERE "token" = $1`, [token]);
    clearSessionCookie(cookieStore);
  }
}
