import webPush from "web-push";
import { db } from "@/lib/db";

const VAPID_CONTACT = "mailto:destek@okulprojesi.com";

const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || "";
const privateKey = process.env.VAPID_PRIVATE_KEY || "";

// Keys are never generated here: a transient key pair would invalidate every
// stored subscription on restart, and printing a private key leaks a secret.
const missingVapidVariables = [
  publicKey ? null : "NEXT_PUBLIC_VAPID_PUBLIC_KEY",
  privateKey ? null : "VAPID_PRIVATE_KEY",
].filter((name): name is string => name !== null);

export const isPushConfigured = missingVapidVariables.length === 0;

if (isPushConfigured) {
  webPush.setVapidDetails(VAPID_CONTACT, publicKey, privateKey);
}

/** The VAPID public key, or null when web push is disabled. */
export const vapidPublicKey = isPushConfigured ? publicKey : null;

let hasWarnedAboutMissingKeys = false;

function warnPushDisabledOnce() {
  if (hasWarnedAboutMissingKeys) return;
  hasWarnedAboutMissingKeys = true;
  console.warn(
    `Web push is disabled: missing environment variable(s): ${missingVapidVariables.join(
      ", "
    )}. See .env.example.`
  );
}

function getStatusCode(error: unknown): number | undefined {
  if (typeof error === "object" && error !== null && "statusCode" in error) {
    const statusCode = (error as { statusCode?: unknown }).statusCode;
    return typeof statusCode === "number" ? statusCode : undefined;
  }
  return undefined;
}

type PushSubscriptionRow = {
  endpoint: string;
  p256dh: string;
  auth: string;
};

export async function sendPushNotification(
  userId: string,
  payload: { title: string; body: string; url?: string }
) {
  if (!isPushConfigured) {
    warnPushDisabledOnce();
    return;
  }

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
      } catch (error: unknown) {
        const statusCode = getStatusCode(error);
        if (statusCode === 404 || statusCode === 410) {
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
