import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { db } from "@/lib/db";
import { ensureDir, generateStoredFileName } from "@/lib/services/homeworks/storage";

const STORAGE_ROOT = path.join(process.cwd(), "storage", "message-attachments");
const MAX_FILE_BYTES = 10 * 1024 * 1024;

type MessageAttachmentRow = {
  id: string;
  messageId: string;
  originalName: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  filePath: string;
};

let schemaReady: Promise<void> | null = null;

export type MessageAttachmentSummary = Pick<
  MessageAttachmentRow,
  "id" | "messageId" | "originalName" | "mimeType" | "fileSize"
>;

export async function ensureMessageAttachmentSchema() {
  schemaReady ??= db.query(`
    CREATE TABLE IF NOT EXISTS "MessageAttachment" (
      "id" TEXT NOT NULL,
      "messageId" TEXT NOT NULL,
      "originalName" TEXT NOT NULL,
      "fileName" TEXT NOT NULL,
      "mimeType" TEXT NOT NULL,
      "fileSize" INTEGER NOT NULL,
      "filePath" TEXT NOT NULL,
      "uploadedByUserId" TEXT NOT NULL,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "MessageAttachment_pkey" PRIMARY KEY ("id"),
      CONSTRAINT "MessageAttachment_messageId_fkey"
        FOREIGN KEY ("messageId") REFERENCES "Message"("id") ON DELETE CASCADE ON UPDATE CASCADE,
      CONSTRAINT "MessageAttachment_uploadedByUserId_fkey"
        FOREIGN KEY ("uploadedByUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
    );
    CREATE INDEX IF NOT EXISTS "MessageAttachment_messageId_idx"
      ON "MessageAttachment"("messageId");
  `).then(() => undefined);

  await schemaReady;
}

export async function saveMessageAttachment(params: {
  messageId: string;
  uploadedByUserId: string;
  file: File;
}) {
  if (params.file.size <= 0) {
    return null;
  }

  if (params.file.size > MAX_FILE_BYTES) {
    throw new Error("file-too-large");
  }

  await ensureMessageAttachmentSchema();

  const dir = path.join(STORAGE_ROOT, params.messageId);
  await ensureDir(dir);

  const storedName = generateStoredFileName(params.file.name);
  const storedPath = path.join(dir, storedName);
  const bytes = new Uint8Array(await params.file.arrayBuffer());
  await fs.writeFile(storedPath, bytes);

  const attachmentId = crypto.randomUUID();
  await db.query(
    `INSERT INTO "MessageAttachment"
       ("id", "messageId", "originalName", "fileName", "mimeType", "fileSize", "filePath", "uploadedByUserId", "createdAt")
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())`,
    [
      attachmentId,
      params.messageId,
      params.file.name,
      storedName,
      params.file.type || "application/octet-stream",
      params.file.size,
      storedPath,
      params.uploadedByUserId,
    ]
  );

  return attachmentId;
}

export async function getMessageAttachments(messageIds: string[]) {
  if (messageIds.length === 0) {
    return [] as MessageAttachmentSummary[];
  }

  await ensureMessageAttachmentSchema();

  const result = await db.query<MessageAttachmentSummary>(
    `SELECT "id", "messageId", "originalName", "mimeType", "fileSize"
     FROM "MessageAttachment"
     WHERE "messageId" = ANY($1::text[])
     ORDER BY "createdAt" ASC`,
    [messageIds]
  );

  return result.rows;
}

export async function getMessageAttachmentForDownload(params: {
  userId: string;
  attachmentId: string;
}) {
  await ensureMessageAttachmentSchema();

  const result = await db.query<MessageAttachmentRow>(
    `SELECT a."id", a."messageId", a."originalName", a."fileName",
            a."mimeType", a."fileSize", a."filePath"
     FROM "MessageAttachment" a
     JOIN "Message" m ON m."id" = a."messageId"
     WHERE a."id" = $1
       AND (m."senderId" = $2 OR m."receiverId" = $2)
     LIMIT 1`,
    [params.attachmentId, params.userId]
  );

  const attachment = result.rows[0] ?? null;

  if (!attachment) {
    throw new Error("Dosya bulunamadı veya yetkiniz yok.");
  }

  return attachment;
}

