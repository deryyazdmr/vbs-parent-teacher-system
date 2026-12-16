import Link from "next/link";
import {
  BookOpen,
  CalendarDays,
  ChevronLeft,
  Clock,
  FileText,
  Home,
  MessageCircle,
  Paperclip,
  Send,
  Settings,
} from "lucide-react";
import { requireAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import { toDisplayName } from "@/lib/format";
import { getParentStudents } from "@/lib/services/parents/students";
import { getMessageAttachments, MessageAttachmentSummary } from "@/lib/services/messages/attachments";
import { sendParentMessageAction } from "./actions";

type ParentMessagesPageProps = {
  searchParams?: Promise<{
    studentId?: string;
    error?: string;
  }>;
};

type MessageRow = {
  id: string;
  content: string;
  createdAt: Date;
  senderId: string;
  senderName: string;
  isRead: boolean;
};

const errorMessages: Record<string, string> = {
  "missing-fields": "Mesaj yazmadan gönderemezsiniz.",
  "file-too-large": "Ek dosya en fazla 10 MB olabilir.",
  "outside-hours": "Sadece 08:00 - 21:00 arası mesaj gönderebilirsiniz.",
  "teacher-not-found": "Bu öğrenci için öğretmen bulunamadı.",
};

function formatMessageDate(date: Date) {
  return new Date(date).toLocaleString("tr-TR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default async function ParentMessagesPage({
  searchParams,
}: ParentMessagesPageProps) {
  const user = await requireAuth("PARENT");
  const params = searchParams ? await searchParams : {};
  const students = await getParentStudents(user.id);

  if (students.length === 0) {
    return (
      <main className="parent-page">
        <section className="parent-hero">
          <div className="hero-top">
            <Link href="/parent/dashboard" className="hero-icon-button" aria-label="Geri">
              <ChevronLeft size={24} />
            </Link>
            <div>
              <h1 className="hero-title">Mesajlar</h1>
              <p className="hero-subtitle">Öğrenci kaydı bulunamadı</p>
            </div>
            <div style={{ width: 56 }} />
          </div>
        </section>
      </main>
    );
  }

  const activeStudent =
    students.find((student) => student.id === params.studentId) ?? students[0];

  const messages = activeStudent.teacherUserId
    ? await db.query<MessageRow>(
        `SELECT m."id", m."content", m."createdAt", m."senderId", m."isRead",
                u."name" as "senderName"
         FROM "Message" m
         JOIN "User" u ON u."id" = m."senderId"
         WHERE (
           m."senderId" = $1 AND m."receiverId" = $2
         ) OR (
           m."senderId" = $2 AND m."receiverId" = $1
         )
         ORDER BY m."createdAt" ASC`,
        [user.id, activeStudent.teacherUserId]
      )
    : { rows: [] as MessageRow[] };
  const attachments = await getMessageAttachments(messages.rows.map((message) => message.id));

  const errorMessage = params.error ? errorMessages[params.error] : null;

  return (
    <main className="parent-page">
      {/* Compact Chat Header */}
      <section className="chat-header">
        <Link
          href={`/parent/dashboard?studentId=${activeStudent.id}`}
          className="chat-back-btn"
          aria-label="Geri"
        >
          <ChevronLeft size={22} />
        </Link>
        <div className="chat-header-info">
          <h1>{activeStudent.teacherName ?? "Öğretmen"}</h1>
          <p>{activeStudent.name} · {activeStudent.classroomName ?? "Sınıf"}</p>
        </div>
        <div className="chat-header-hours">
          <Clock size={14} />
          <span>08-21</span>
        </div>
      </section>

      {/* Messages Area */}
      <section className="chat-body">
        {errorMessage && <p className="chat-error">{errorMessage}</p>}

        <div className="chat-messages">
          {messages.rows.length === 0 ? (
            <div className="chat-empty">
              <MessageCircle size={32} />
              <p>Henüz mesaj yok</p>
            </div>
          ) : (
            messages.rows.map((message) => {
              const isMine = message.senderId === user.id;
              const messageAttachments = attachments.filter(
                (attachment) => attachment.messageId === message.id
              );

              return (
                <article
                  key={message.id}
                  className={`chat-bubble ${isMine ? "mine" : "theirs"}`}
                >
                  {!isMine && (
                    <span className="chat-bubble-name">{toDisplayName(message.senderName)}</span>
                  )}
                  <p>{message.content}</p>
                  {messageAttachments.length > 0 && (
                    <div className="chat-attachments">
                      {messageAttachments.map((attachment: MessageAttachmentSummary) => (
                        <a
                          key={attachment.id}
                          href={`/api/files/message-attachments/${attachment.id}?inline=1`}
                          className={
                            attachment.mimeType.startsWith("image/")
                              ? "chat-image-attachment"
                              : ""
                          }
                          target="_blank"
                          rel="noreferrer"
                        >
                          {attachment.mimeType.startsWith("image/") ? (
                            <img
                              src={`/api/files/message-attachments/${attachment.id}?inline=1`}
                              alt={attachment.originalName}
                            />
                          ) : (
                            <>
                              <FileText size={15} />
                              <span>{attachment.originalName}</span>
                            </>
                          )}
                        </a>
                      ))}
                    </div>
                  )}
                  <span className="chat-bubble-time">{formatMessageDate(message.createdAt)}</span>
                </article>
              );
            })
          )}
        </div>
      </section>

      {/* Input Bar */}
      <form action={sendParentMessageAction} className="chat-input-bar">
        <input type="hidden" name="studentId" value={activeStudent.id} />
        <label className="chat-attach-button" aria-label="Fotoğraf veya belge ekle">
          <Paperclip size={18} />
          <input
            type="file"
            name="attachment"
            accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt"
            disabled={!activeStudent.teacherUserId}
          />
        </label>
        <input
          type="text"
          name="content"
          placeholder={
            activeStudent.teacherUserId
              ? "Mesajınızı yazın..."
              : "Öğretmen atanmadı"
          }
          disabled={!activeStudent.teacherUserId}
          autoComplete="off"
        />
        <button type="submit" disabled={!activeStudent.teacherUserId} aria-label="Gönder">
          <Send size={18} />
        </button>
      </form>

      <nav className="bottom-nav">
        <Link href={`/parent/dashboard?studentId=${activeStudent.id}`} className="bottom-nav-item">
          <Home size={22} />
          <span>Ana Sayfa</span>
        </Link>
        <Link href={`/parent/homeworks?studentId=${activeStudent.id}`} className="bottom-nav-item">
          <BookOpen size={22} />
          <span>Ödevler</span>
        </Link>
        <Link href={`/parent/messages?studentId=${activeStudent.id}`} className="bottom-nav-item active">
          <MessageCircle size={22} />
          <span>Mesajlar</span>
        </Link>
        <Link href={`/parent/attendance?studentId=${activeStudent.id}`} className="bottom-nav-item">
          <CalendarDays size={22} />
          <span>Yoklama</span>
        </Link>
        <Link href="/parent/settings" className="bottom-nav-item">
          <Settings size={22} />
          <span>Ayarlar</span>
        </Link>
      </nav>
    </main>
  );
}
