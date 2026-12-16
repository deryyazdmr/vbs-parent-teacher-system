import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { createNotification } from "@/lib/services/notifications";
import { getTeacherMessageSettings, isMessagingAllowedBySettings } from "@/lib/services/message-settings";
import { sendPushNotification } from "@/lib/services/push-notifications";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const chatPartnerId = searchParams.get("chatPartnerId");
  const lastMessageTime = searchParams.get("lastMessageTime");

  if (!chatPartnerId) {
    return NextResponse.json({ error: "chatPartnerId is required" }, { status: 400 });
  }

  try {
    let queryText = `
      SELECT m."id", m."content", m."createdAt", m."senderId", m."isRead",
             u."name" as "senderName"
      FROM "Message" m
      JOIN "User" u ON u."id" = m."senderId"
      WHERE (
        (m."senderId" = $1 AND m."receiverId" = $2) OR
        (m."senderId" = $2 AND m."receiverId" = $1)
      )
    `;
    const params: any[] = [chatPartnerId, user.id];

    if (lastMessageTime) {
      queryText += ` AND m."createdAt" > $3`;
      params.push(new Date(lastMessageTime));
    }

    queryText += ` ORDER BY m."createdAt" ASC`;

    const result = await db.query(queryText, params);

    // Mark these as read
    await db.query(
      `UPDATE "Message"
       SET "isRead" = true
       WHERE "senderId" = $1 AND "receiverId" = $2 AND "isRead" = false`,
      [chatPartnerId, user.id]
    );

    return NextResponse.json({ messages: result.rows });
  } catch (error) {
    console.error("Failed to fetch messages:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { receiverId, content, classCode, studentId } = await req.json();

    if (!receiverId || !content) {
      return NextResponse.json({ error: "Missing fields" }, { status: 400 });
    }

    // If parent is sending, enforce teacher message hour settings
    if (user.role === "PARENT") {
      const settings = await getTeacherMessageSettings(receiverId);
      if (!isMessagingAllowedBySettings(settings)) {
        return NextResponse.json({ error: "outside-hours" }, { status: 403 });
      }
    }

    const messageId = crypto.randomUUID();
    await db.query(
      `INSERT INTO "Message" ("id", "content", "senderId", "receiverId", "isRead", "createdAt")
       VALUES ($1, $2, $3, $4, false, NOW())`,
      [messageId, content, user.id, receiverId]
    );

    // Create notification
    let notificationTitle = "";
    let notificationBody = content;
    let notificationHref = "";

    if (user.role === "TEACHER") {
      notificationTitle = "Öğretmenden yeni mesaj";
      notificationHref = studentId ? `/parent/messages?studentId=${studentId}` : "/parent/messages";
    } else {
      notificationTitle = "Veliden yeni mesaj";
      notificationHref = `/teacher/classes/${classCode || ""}/messages?parentUserId=${user.id}`;
    }

    await createNotification({
      recipientUserId: receiverId,
      studentId: studentId || null,
      type: "MESSAGE",
      title: notificationTitle,
      body: notificationBody,
      href: notificationHref,
    });

    // Deliver Web Push Notification dynamically
    if (user.role === "PARENT") {
      await sendPushNotification(receiverId, {
        title: "Veliden yeni mesaj",
        body: `${user.name}: ${content}`,
        url: `/teacher/classes/${classCode || ""}/messages?parentUserId=${user.id}`
      });
    } else {
      await sendPushNotification(receiverId, {
        title: "Öğretmenden yeni mesaj",
        body: `${user.name}: ${content}`,
        url: studentId ? `/parent/messages?studentId=${studentId}` : "/parent/messages"
      });
    }

    return NextResponse.json({
      success: true,
      message: {
        id: messageId,
        content,
        createdAt: new Date().toISOString(),
        senderId: user.id,
        senderName: user.name,
        isRead: false,
      }
    });
  } catch (error) {
    console.error("Failed to send message:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
