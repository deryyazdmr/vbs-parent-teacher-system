import webPush from "web-push";
import { db } from "@/lib/db";

let publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || "";
let privateKey = process.env.VAPID_PRIVATE_KEY || "";

if (!publicKey || !privateKey) {
  // Generate transient keys for zero-config startup
  const keys = webPush.generateVAPIDKeys();
  publicKey = keys.publicKey;
  privateKey = keys.privateKey;
  console.warn("⚠️ Web Push için VAPID anahtarları .env içinde bulunamadı! Bu oturum için geçici anahtarlar üretildi. Kalıcı olmasını istiyorsanız bunları .env dosyasına ekleyin:", {
    NEXT_PUBLIC_VAPID_PUBLIC_KEY: publicKey,
    VAPID_PRIVATE_KEY: privateKey
  });
}

webPush.setVapidDetails(
  "mailto:destek@okulprojesi.com",
  publicKey,
  privateKey
);

export { publicKey as vapidPublicKey };

type PushSubscriptionRow = {
  endpoint: string;
  p256dh: string;
  auth: string;
};

export async function sendPushNotification(
  userId: string,
  payload: { title: string; body: string; url?: string }
) {
  try {
    const subscriptions = await db.query<PushSubscriptionRow>(
      `SELECT "endpoint", "p256dh", "auth"
       FROM "PushSubscription"
       WHERE "userId" = $1`,
      [userId]
    );

    if (subscriptions.rows.length === 0) return;

    const payloadString = JSON.stringify(payload);

    const promises = subscriptions.rows.map(async (sub) => {
      const pushSubscription = {
        endpoint: sub.endpoint,
        keys: {
          p256dh: sub.p256dh,
          auth: sub.auth,
        },
      };

      try {
        await webPush.sendNotification(pushSubscription, payloadString);
      } catch (error: any) {
        if (error.statusCode === 404 || error.statusCode === 410) {
          await db.query(
            `DELETE FROM "PushSubscription" WHERE "endpoint" = $1`,
            [sub.endpoint]
          );
        } else {
          console.error("Failed to send push notification to subscription:", sub.endpoint, error);
        }
      }
    });

    await Promise.all(promises);
  } catch (error) {
    console.error("Failed to send push notifications for user:", userId, error);
  }
}
