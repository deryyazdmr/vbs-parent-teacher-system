import fs from "fs/promises";
import { requireAuth } from "@/lib/auth";
import { buildAttachmentHeaders } from "@/lib/attachment-download";
import { getMessageAttachmentForDownload } from "@/lib/services/messages/attachments";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ attachmentId: string }> }
) {
  const user = await requireAuth();
  const { attachmentId } = await params;

  let info: Awaited<ReturnType<typeof getMessageAttachmentForDownload>>;
  try {
    info = await getMessageAttachmentForDownload({ userId: user.id, attachmentId });
  } catch {
    // Missing attachment or no permission: do not leak which of the two it is.
    return new Response("Not Found", {
      status: 404,
      headers: { "X-Content-Type-Options": "nosniff" },
    });
  }

  const fileBuffer = await fs.readFile(info.filePath);
  const url = new URL(request.url);

  return new Response(fileBuffer, {
    headers: buildAttachmentHeaders({
      mimeType: info.mimeType,
      originalName: info.originalName,
      inline: url.searchParams.get("inline") === "1",
    }),
  });
}
