"use client";

import React, { useEffect, useState } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { CheckCircle, X } from "lucide-react";

export default function SuccessBanner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [isVisible, setIsVisible] = useState(false);
  const [message, setMessage] = useState("");

  const successCode = searchParams?.get("success");

  useEffect(() => {
    const validCodes = ["student-deleted", "homework-deleted", "student-added"];
    if (successCode && validCodes.includes(successCode)) {
      let msg = "";
      if (successCode === "student-deleted") msg = "Öğrenci başarıyla silindi.";
      else if (successCode === "homework-deleted") msg = "Ödev başarıyla silindi.";
      else if (successCode === "student-added") msg = "Öğrenci başarıyla eklendi.";
      
      setMessage(msg);
      setIsVisible(true);
      
      // Auto-hide after 5 seconds
      const timer = setTimeout(() => {
        setIsVisible(false);
        // Clean up URL
        const params = new URLSearchParams(searchParams?.toString());
        params.delete("success");
        router.replace(`${pathname}${params.toString() ? `?${params.toString()}` : ""}`);
      }, 5000);

      return () => clearTimeout(timer);
    }
  }, [successCode, pathname, router, searchParams]);

  if (!isVisible) return null;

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
        onClick={() => setIsVisible(false)}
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
