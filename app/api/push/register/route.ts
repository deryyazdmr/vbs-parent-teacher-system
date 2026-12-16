import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { endpoint, keys } = await req.json();

    if (!endpoint || !keys || !keys.p256dh || !keys.auth) {
      return NextResponse.json({ error: "Invalid subscription details" }, { status: 400 });
    }

    const existing = await db.query(
      `SELECT "id" FROM "PushSubscription" WHERE "endpoint" = $1 LIMIT 1`,
      [endpoint]
    );

    if (existing.rows.length > 0) {
      await db.query(
        `UPDATE "PushSubscription"
         SET "userId" = $1, "p256dh" = $2, "auth" = $3
         WHERE "endpoint" = $4`,
        [user.id, keys.p256dh, keys.auth, endpoint]
      );
    } else {
      await db.query(
        `INSERT INTO "PushSubscription" ("id", "userId", "endpoint", "p256dh", "auth", "createdAt")
         VALUES ($1, $2, $3, $4, $5, NOW())`,
        [crypto.randomUUID(), user.id, endpoint, keys.p256dh, keys.auth]
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to register push subscription:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
