"use client";

import React, { useCallback, useEffect } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { CheckCircle, X } from "lucide-react";

const SUCCESS_MESSAGES: Record<string, string> = {
  "student-deleted": "Öğrenci başarıyla silindi.",
  "homework-deleted": "Ödev başarıyla silindi.",
  "student-added": "Öğrenci başarıyla eklendi.",
};

export default function SuccessBanner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const successCode = searchParams?.get("success");
  // Visibility is derived from the URL rather than copied into state inside an
  // effect, which would trigger cascading renders.
  const message = successCode ? SUCCESS_MESSAGES[successCode] : undefined;

  const dismiss = useCallback(() => {
    // Clean up URL; that also hides the banner, because it is derived from it.
    const params = new URLSearchParams(searchParams?.toString());
    params.delete("success");
    router.replace(`${pathname}${params.toString() ? `?${params.toString()}` : ""}`);
  }, [pathname, router, searchParams]);

  useEffect(() => {
    if (!message) return;

    // Auto-hide after 5 seconds
    const timer = setTimeout(dismiss, 5000);

    return () => clearTimeout(timer);
  }, [message, dismiss]);

  if (!message) return null;

  return (
    <div 
      className="success-banner"
      style={{
        position: 'fixed',
        top: '24px',
        right: '24px',
        zIndex: 10000,
        background: '#10b981',
        color: 'white',
        padding: '16px 20px',
        borderRadius: '16px',
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        boxShadow: '0 10px 25px rgba(16, 185, 129, 0.3)',
        animation: 'slideIn 0.3s ease-out forwards',
        fontWeight: 600,
        minWidth: '280px'
      }}
    >
      <CheckCircle size={22} />
      <span style={{ flex: 1 }}>{message}</span>
      <button 
        onClick={dismiss}
        style={{ 
          background: 'transparent', 
          border: 'none', 
          color: 'white', 
          cursor: 'pointer',
          padding: '4px',
          display: 'flex',
          opacity: 0.8
        }}
      >
        <X size={18} />
      </button>

      <style jsx>{`
        @keyframes slideIn {
          from { transform: translateX(100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
      `}</style>
    </div>
  );
}
