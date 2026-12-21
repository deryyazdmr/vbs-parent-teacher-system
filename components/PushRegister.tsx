"use client";

import { useEffect, useState } from "react";
import { Bell, X } from "lucide-react";

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function isPushSupported() {
  return (
    typeof window !== "undefined" &&
    "serviceWorker" in navigator &&
    "PushManager" in window
  );
}

async function syncSubscription() {
  try {
    const registration = await navigator.serviceWorker.register("/sw.js");
    let subscription = await registration.pushManager.getSubscription();

    if (!subscription) {
      const keyRes = await fetch("/api/push/key");
      // Web push is not configured on the server: do not try to subscribe.
      if (!keyRes.ok) return;
      const { publicKey } = await keyRes.json();
      if (!publicKey) return;

      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey),
      });
    }

    const rawSub = subscription.toJSON();
    await fetch("/api/push/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        endpoint: subscription.endpoint,
        keys: {
          p256dh: rawSub.keys?.p256dh,
          auth: rawSub.keys?.auth,
        },
      }),
    });
  } catch (err) {
    console.error("Failed to sync push subscription:", err);
  }
}

export default function PushRegister() {
  const [showBanner, setShowBanner] = useState(false);
  // Resolved once on mount instead of through setState in an effect; the first
  // render returns null either way, because showBanner starts false.
  const [isSupported] = useState(isPushSupported);

  useEffect(() => {
    if (!isSupported) {
      return;
    }

    if (Notification.permission === "granted") {
      syncSubscription();
    } else if (Notification.permission === "default") {
      const dismissed = localStorage.getItem("push-notification-prompt-dismissed");
      if (!dismissed) {
        const timeout = setTimeout(() => setShowBanner(true), 3000);
        return () => clearTimeout(timeout);
      }
    }
  }, [isSupported]);

  const handleEnable = async () => {
    setShowBanner(false);
    try {
      const permission = await Notification.requestPermission();
      if (permission === "granted") {
        await syncSubscription();
      } else {
        localStorage.setItem("push-notification-prompt-dismissed", "true");
      }
    } catch (err) {
      console.error("Error requesting notification permission:", err);
    }
  };

  const handleDismiss = () => {
    setShowBanner(false);
    localStorage.setItem("push-notification-prompt-dismissed", "true");
  };

  if (!isSupported || !showBanner) return null;

  return (
    <div className="push-banner-container">
      <div className="push-banner-content">
        <div className="push-banner-text-group">
          <div className="push-banner-icon">
            <Bell size={20} />
          </div>
          <div>
            <h4>Anlık Bildirimleri Açın</h4>
            <p>Yeni mesajlardan ve gelişmelerden anında haberdar olun.</p>
          </div>
        </div>
        <div className="push-banner-actions">
          <button onClick={handleEnable} className="push-banner-btn-primary">
            Etkinleştir
          </button>
          <button onClick={handleDismiss} className="push-banner-btn-close" aria-label="Kapat">
            <X size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
