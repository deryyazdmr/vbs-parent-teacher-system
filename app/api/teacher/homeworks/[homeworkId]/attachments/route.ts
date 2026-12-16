import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { addHomeworkAttachment } from "@/lib/services/homeworks/service";

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10MB

export async function POST(
  request: Request,
  { params }: { params: Promise<{ homeworkId: string }> }
) {
  const user = await requireAuth("TEACHER");
  const { homeworkId } = await params;

  const formData = await request.formData();
  const file = formData.get("file");

  if (!file || !(file instanceof File)) {
    return NextResponse.json({ error: "missing-file" }, { status: 400 });
  }

  if (file.size > MAX_FILE_BYTES) {
    return NextResponse.json({ error: "file-too-large" }, { status: 413 });
  }

  const bytes = new Uint8Array(await file.arrayBuffer());

  const attachmentId = await addHomeworkAttachment({
    teacherUserId: user.id,
    homeworkId,
    originalName: file.name,
    mimeType: file.type || "application/octet-stream",
    fileSize: file.size,
    bytes,
  });

  return NextResponse.json({ attachmentId }, { status: 201 });
}

