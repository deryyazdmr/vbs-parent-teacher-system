"use client";

import { useState } from "react";
import { Pencil, Trash2, Users, X } from "lucide-react";
import {
  deleteAnnouncementAction,
  updateAnnouncementAction,
} from "./actions";

export type AnnouncementListItem = {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  audienceCount: number;
};

type AnnouncementListProps = {
  classCode: string;
  announcements: AnnouncementListItem[];
};

function formatAnnouncementDate(date: string) {
  return new Date(date).toLocaleString("tr-TR", {
    day: "2-digit",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function AnnouncementList({
  classCode,
  announcements,
}: AnnouncementListProps) {
  const [editing, setEditing] = useState<AnnouncementListItem | null>(null);

  if (announcements.length === 0) {
    return <p className="empty-msg">Henüz duyuru yayınlanmamış.</p>;
  }

  return (
    <>
      {announcements.map((announcement) => (
        <article key={announcement.id} className="teacher-announcement-card">
          <div>
            <strong>{announcement.title}</strong>
            <p>{announcement.content}</p>
            <span>{formatAnnouncementDate(announcement.createdAt)}</span>
            <small>
              <Users size={15} />
              {announcement.audienceCount} kişi
            </small>
          </div>

          <div className="announcement-card-actions">
            <button
              type="button"
              aria-label="Duyuruyu düzenle"
              onClick={() => setEditing(announcement)}
            >
              <Pencil size={18} />
            </button>

            <form action={deleteAnnouncementAction}>
              <input type="hidden" name="classCode" value={classCode} />
              <input type="hidden" name="announcementId" value={announcement.id} />
              <button
                type="submit"
                aria-label="Duyuruyu sil"
                onClick={(event) => {
                  const confirmed = window.confirm("Bu duyuruyu silmek istiyor musunuz?");
                  if (!confirmed) event.preventDefault();
                }}
              >
                <Trash2 size={18} />
              </button>
            </form>
          </div>
        </article>
      ))}

      {editing && (
        <div className="announcement-modal-backdrop">
          <section
            className="announcement-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="announcement-edit-title"
          >
            <button
              type="button"
              className="announcement-modal-close"
              aria-label="Kapat"
              onClick={() => setEditing(null)}
            >
              <X size={20} />
            </button>

            <h2 id="announcement-edit-title">Duyuruyu Düzenle</h2>

            <form action={updateAnnouncementAction} className="announcement-modal-form">
              <input type="hidden" name="classCode" value={classCode} />
              <input type="hidden" name="announcementId" value={editing.id} />

              <label>
                <span>Duyuru Başlığı</span>
                <input name="title" defaultValue={editing.title} />
              </label>

              <label>
                <span>Duyuru İçeriği</span>
                <textarea name="content" rows={6} defaultValue={editing.content} />
              </label>

              <div className="announcement-modal-actions">
                <button type="button" className="cancel" onClick={() => setEditing(null)}>
                  İptal
                </button>
                <button type="submit" className="send">
                  Güncelle
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </>
  );
}
