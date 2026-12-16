"use client";

import React from "react";
import { AlertTriangle, X } from "lucide-react";

type ConfirmModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmText?: string;
  cancelText?: string;
  variant?: "danger" | "warning" | "info";
};

export default function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmText = "Onayla",
  cancelText = "İptal",
  variant = "danger",
}: ConfirmModalProps) {
  if (!isOpen) return null;

  return (
    <div className="announcement-modal-backdrop" style={{ zIndex: 9999 }}>
      <div 
        className="announcement-modal confirm-modal" 
        role="dialog" 
        aria-modal="true"
        style={{ maxWidth: '400px', textAlign: 'center', padding: '32px 24px' }}
      >
        <button 
          onClick={onClose} 
          className="announcement-modal-close"
          style={{ position: 'absolute', top: '16px', right: '16px' }}
          aria-label="Kapat"
        >
          <X size={20} />
        </button>

        <div style={{ 
          display: 'flex', 
          flexDirection: 'column', 
          alignItems: 'center', 
          gap: '16px',
          marginBottom: '24px'
        }}>
          <div style={{
            width: '64px',
            height: '64px',
            borderRadius: '20px',
            background: variant === 'danger' ? 'rgba(239, 68, 68, 0.15)' : 'rgba(245, 158, 11, 0.15)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: variant === 'danger' ? '#ef4444' : '#f59e0b',
            marginBottom: '8px'
          }}>
            <AlertTriangle size={32} />
          </div>
          
          <h2 style={{ margin: 0, fontSize: '24px', fontWeight: 900, color: 'var(--text-main)' }}>{title}</h2>
          <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '16px', lineHeight: 1.6 }}>{description}</p>
        </div>

        <div className="announcement-modal-actions" style={{ gridTemplateColumns: '1fr 1fr', gap: '14px', marginTop: 0 }}>
          <button 
            type="button" 
            className="cancel" 
            onClick={onClose}
            style={{ width: '100%', margin: 0, height: '52px', borderRadius: '14px', fontWeight: 700 }}
          >
            {cancelText}
          </button>
          <button 
            type="button" 
            className="send" 
            onClick={() => {
              onConfirm();
              onClose();
            }}
            style={{ 
              width: '100%', 
              margin: 0, 
              height: '52px',
              borderRadius: '14px',
              fontWeight: 700,
              background: variant === 'danger' ? '#ef4444' : '#f59e0b',
              border: 'none',
              color: 'white',
              boxShadow: variant === 'danger' ? '0 8px 20px rgba(239, 68, 68, 0.3)' : '0 8px 20px rgba(245, 158, 11, 0.3)'
            }}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
