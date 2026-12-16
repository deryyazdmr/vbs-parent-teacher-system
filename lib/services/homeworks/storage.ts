import path from "path";
import crypto from "crypto";
import fs from "fs/promises";

const STORAGE_ROOT = path.join(process.cwd(), "storage", "homework-attachments");

export function getHomeworkAttachmentDir(homeworkId: string) {
  return path.join(STORAGE_ROOT, homeworkId);
}

export async function ensureDir(dirPath: string) {
  await fs.mkdir(dirPath, { recursive: true });
}

export function inferExtension(originalName: string) {
  const ext = path.extname(originalName || "").toLowerCase();
  return ext && ext.length <= 12 ? ext : "";
}

export function generateStoredFileName(originalName: string) {
  const ext = inferExtension(originalName);
  return `${crypto.randomUUID()}${ext}`;
}

