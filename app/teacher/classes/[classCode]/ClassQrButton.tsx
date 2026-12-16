"use client";

import { useState } from "react";
import QRCode from "react-qr-code";
import { QrCode, X } from "lucide-react";
import { formatCompactClassroomName, formatDisplayJoinCode } from "@/lib/classroom-format";

type ClassQrButtonProps = {
  className: string;
  classCode: string;
  joinUrl: string;
};

export default function ClassQrButton({
  className,
  classCode,
  joinUrl,
}: ClassQrButtonProps) {
  const [open, setOpen] = useState(false);
  const compactClassName = formatCompactClassroomName(className);
  const displayClassCode = formatDisplayJoinCode(classCode);

  return (
    <>
      <button
        className="teacher-hero-qr"
        type="button"
        aria-label="QR kodu büyüt"
        onClick={() => setOpen(true)}
      >
        <QrCode size={24} />
      </button>

      {open && (
        <div className="class-qr-modal-backdrop" onClick={() => setOpen(false)}>
          <section
            className="class-qr-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="class-qr-title"
            onClick={(event) => event.stopPropagation()}
          >
            <header>
              <div>
                <h2 id="class-qr-title">Sınıf Katılım QR</h2>
                <p>{compactClassName}</p>
              </div>
              <button type="button" aria-label="Kapat" onClick={() => setOpen(false)}>
                <X size={22} />
              </button>
            </header>

            <div className="class-qr-code-box">
              <QRCode value={joinUrl} size={220} />
            </div>

            <div className="class-qr-code-text">
              <span>Sınıf Kodu</span>
              <strong>{displayClassCode}</strong>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
