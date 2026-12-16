import fs from "fs/promises";
import path from "path";
import { requireAuth } from "@/lib/auth";
import { getMessageAttachmentForDownload } from "@/lib/services/messages/attachments";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ attachmentId: string }> }
) {
  const user = await requireAuth();
  const { attachmentId } = await params;
  const info = await getMessageAttachmentForDownload({ userId: user.id, attachmentId });
  const fileBuffer = await fs.readFile(info.filePath);
  const filename = path.basename(info.originalName);
  const url = new URL(request.url);
  const disposition = url.searchParams.get("inline") === "1" ? "inline" : "attachment";

  return new Response(fileBuffer, {
    headers: {
      "Content-Type": info.mimeType,
      "Content-Disposition": `${disposition}; filename="${encodeURIComponent(filename)}"`,
      "Cache-Control": "private, max-age=0, no-store",
    },
  });
}

