"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { createAnnouncementAction } from "./actions";

type AnnouncementDialogProps = {
  classCode: string;
  recipientCount: number;
  errorMessage: string | null;
};

export default function AnnouncementDialog({
  classCode,
  recipientCount,
  errorMessage,
}: AnnouncementDialogProps) {
  const [open, setOpen] = useState(Boolean(errorMessage));

  return (
    <>
      <button
        type="button"
        className="announcement-add-button"
        aria-label="Yeni duyuru"
        onClick={() => setOpen(true)}
      >
        <Plus size={26} />
      </button>

      {open && (
        <div className="announcement-modal-backdrop">
          <section
            className="announcement-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="announcement-modal-title"
          >
            <h2 id="announcement-modal-title">Yeni Duyuru</h2>
            {errorMessage && <p className="form-error">{errorMessage}</p>}

            <form action={createAnnouncementAction} className="announcement-modal-form">
              <input type="hidden" name="classCode" value={classCode} />

              <label>
                <span>Duyuru Başlığı</span>
                <input name="title" placeholder="Başlık girin" />
              </label>

              <label>
                <span>Duyuru İçeriği</span>
                <textarea name="content" rows={6} placeholder="Duyuru içeriğini yazın..." />
              </label>

              <div className="announcement-recipients">
                <span>Alıcılar:</span>
                <strong>Tüm Veliler ({recipientCount} kişi)</strong>
              </div>

              <div className="announcement-modal-actions">
                <button type="button" className="cancel" onClick={() => setOpen(false)}>
                  İptal
                </button>
                <button type="submit" className="send">
                  Gönder
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </>
  );
}
