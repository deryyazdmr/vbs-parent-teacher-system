import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, FileText } from "lucide-react";
import { requireAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import { toDisplayName } from "@/lib/format";
import {
  getMessageAttachments,
  MessageAttachmentSummary,
} from "@/lib/services/messages/attachments";
import TeacherMessageForm from "./TeacherMessageForm";

type TeacherMessagesPageProps = {
  params: Promise<{
    classCode: string;
  }>;
  searchParams?: Promise<{
    parentUserId?: string;
    error?: string;
  }>;
};

type ClassroomRow = {
  id: string;
  name: string;
};

type ConversationRow = {
  parentUserId: string;
  parentName: string;
  studentNames: string;
  lastMessageAt: Date | null;
  lastMessage: string | null;
  unreadCount: string;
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
  "parent-not-found": "Bu veli bu sınıfa bağlı görünmüyor.",
};

function formatMessageDate(date: Date) {
  return new Date(date).toLocaleString("tr-TR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default async function TeacherMessagesPage({
  params,
  searchParams,
}: TeacherMessagesPageProps) {
  const { classCode } = await params;
  const query = searchParams ? await searchParams : {};
  const decodedClassCode = decodeURIComponent(classCode);
  const user = await requireAuth("TEACHER");

  const classroomResult = await db.query<ClassroomRow>(
    `SELECT c."id", c."name"
     FROM "Classroom" c
     JOIN "Teacher" t ON t."id" = c."teacherId"
     WHERE c."code" = $1 AND t."userId" = $2
     LIMIT 1`,
    [decodedClassCode, user.id]
  );

  const classroom = classroomResult.rows[0];

  if (!classroom) {
    notFound();
  }

  const conversations = await db.query<ConversationRow>(
    `WITH class_parents AS (
       SELECT pu."id" as "parentUserId", pu."name" as "parentName",
              string_agg(DISTINCT s."name", ', ' ORDER BY s."name") as "studentNames"
       FROM "Student" s
       JOIN "_ParentStudents" ps ON ps."B" = s."id"
       JOIN "Parent" p ON p."id" = ps."A"
       JOIN "User" pu ON pu."id" = p."userId"
       WHERE s."classroomId" = $1
       GROUP BY pu."id", pu."name"
     ),
     message_summary AS (
       SELECT cp."parentUserId",
              MAX(m."createdAt") as "lastMessageAt",
              COUNT(*) FILTER (
                WHERE m."senderId" = cp."parentUserId"
                  AND m."receiverId" = $2
                  AND m."isRead" = false
              )::text as "unreadCount"
       FROM class_parents cp
       LEFT JOIN "Message" m
         ON (m."senderId" = cp."parentUserId" AND m."receiverId" = $2)
         OR (m."senderId" = $2 AND m."receiverId" = cp."parentUserId")
       GROUP BY cp."parentUserId"
     )
     SELECT cp."parentUserId", cp."parentName", cp."studentNames",
            ms."lastMessageAt", ms."unreadCount",
            lm."content" as "lastMessage"
     FROM class_parents cp
     LEFT JOIN message_summary ms ON ms."parentUserId" = cp."parentUserId"
     LEFT JOIN LATERAL (
       SELECT m."content"
       FROM "Message" m
       WHERE (m."senderId" = cp."parentUserId" AND m."receiverId" = $2)
          OR (m."senderId" = $2 AND m."receiverId" = cp."parentUserId")
       ORDER BY m."createdAt" DESC
       LIMIT 1
     ) lm ON true
     ORDER BY ms."lastMessageAt" DESC NULLS LAST, cp."parentName" ASC`,
    [classroom.id, user.id]
  );

  const selectedConversation =
    conversations.rows.find((conversation) => conversation.parentUserId === query.parentUserId) ??
    conversations.rows[0] ??
    null;

  const messages = selectedConversation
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
        [selectedConversation.parentUserId, user.id]
      )
    : { rows: [] as MessageRow[] };
  const attachments = await getMessageAttachments(messages.rows.map((message) => message.id));

  if (selectedConversation) {
    await db.query(
      `UPDATE "Message"
       SET "isRead" = true
       WHERE "senderId" = $1 AND "receiverId" = $2`,
      [selectedConversation.parentUserId, user.id]
    );
  }

  const unreadCount = conversations.rows.reduce(
    (total, conversation) => total + Number(conversation.unreadCount ?? 0),
    0
  );
  const errorMessage = query.error ? errorMessages[query.error] : null;
  const classroomDisplayName = classroom.name.toLocaleUpperCase("tr-TR");

  return (
    <main className="module-page teacher-messages-page">
      <header className="module-header msg-header">
        <div className="module-header-top">
          <Link href={`/teacher/classes/${classCode}`} className="module-back-btn">
            <ChevronLeft size={28} />
          </Link>
          <div className="module-title-group">
            <h1>Mesajlar</h1>
            <p className={unreadCount > 0 ? "has-unread" : ""}>
              <span>{classroomDisplayName}</span>
              {" - "}
              {unreadCount > 0 ? `${unreadCount} okunmamış mesaj` : "Tüm mesajlar okundu"}
            </p>
          </div>
        </div>
      </header>

      {/* <div className="msg-alert">
        <Info size={18} />
        <p>
          <strong>Veli görüşmeleri</strong>
          <br />
          Her konuşma veli hesabı üzerinden tutulur; bu sınıftaki bağlı çocuklar veli adının
          altında görünür.
        </p>
      </div> */}

      {errorMessage && <p className="form-error teacher-message-error">{errorMessage}</p>}

      <section className="teacher-message-layout">
        <aside className="teacher-conversation-list">
          {conversations.rows.length === 0 ? (
            <div className="teacher-message-empty">Bu sınıfta kayıtlı veli bulunmuyor.</div>
          ) : (
            conversations.rows.map((conversation) => {
              const isActive =
                selectedConversation?.parentUserId === conversation.parentUserId;
              const unread = Number(conversation.unreadCount ?? 0);

              return (
                <Link
                  key={conversation.parentUserId}
                  href={`/teacher/classes/${classCode}/messages?parentUserId=${conversation.parentUserId}`}
                  className={[isActive ? "active" : "", unread > 0 ? "has-unread" : ""]
                    .filter(Boolean)
                    .join(" ")}
                >
                  <div className="msg-avatar">
                    {toDisplayName(conversation.parentName).charAt(0).toLocaleUpperCase("tr-TR")}
                  </div>
                  <div>
                    <strong>{toDisplayName(conversation.parentName)}</strong>
                    <span>
                      {conversation.studentNames
                        .split(", ")
                        .map((name) => toDisplayName(name))
                        .join(", ")}
                    </span>
                    <p>{conversation.lastMessage ?? "Henüz mesaj yok"}</p>
                  </div>
                  {unread > 0 && <b aria-label={`${unread} okunmamış mesaj`}>{unread}</b>}
                </Link>
              );
            })
          )}
        </aside>

        <div className="teacher-message-panel">
          {selectedConversation ? (
            <>
              <div className="teacher-message-panel-header">
                <div>
                  <h2>{toDisplayName(selectedConversation.parentName)}</h2>
                  <p>
                    {selectedConversation.studentNames
                      .split(", ")
                      .map((name) => toDisplayName(name))
                      .join(", ")}
                  </p>
                </div>
              </div>

              <div className="teacher-message-thread">
                {messages.rows.length === 0 ? (
                  <div className="teacher-message-empty">Henüz mesaj yok.</div>
                ) : (
                  messages.rows.map((message) => {
                    const isMine = message.senderId === user.id;
                    const messageAttachments = attachments.filter(
                      (attachment) => attachment.messageId === message.id
                    );

                    return (
                      <article
                        key={message.id}
                        className={`teacher-message-bubble ${isMine ? "mine" : "theirs"}`}
                      >
                        <strong>{isMine ? "Siz" : toDisplayName(message.senderName)}</strong>
                        <p>{message.content}</p>
                        {messageAttachments.length > 0 && (
                          <div className="chat-attachments teacher-chat-attachments">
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
                        <span>{formatMessageDate(message.createdAt)}</span>
                      </article>
                    );
                  })
                )}
              </div>

              <TeacherMessageForm
                classCode={classCode}
                receiverId={selectedConversation.parentUserId}
              />
            </>
          ) : (
            <div className="teacher-message-empty">Mesajlaşılacak veli bulunmuyor.</div>
          )}
        </div>
      </section>
    </main>
  );
}
