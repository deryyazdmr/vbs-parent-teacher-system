import path from "path";

/**
 * MIME types that are safe to render in the browser with `?inline=1`.
 * Anything else (notably text/html and image/svg+xml, which can run script in
 * the app's own origin) is always forced to download as an opaque byte stream.
 */
const INLINE_SAFE_MIME_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/gif",
  "image/webp",
  "application/pdf",
]);

function normalizeMimeType(mimeType: string | null | undefined) {
  return (mimeType ?? "").split(";")[0].trim().toLowerCase();
}

/**
 * Builds the response headers used by the attachment download routes.
 * Always sets `X-Content-Type-Options: nosniff` so the browser cannot sniff a
 * different type out of the bytes.
 */
export function buildAttachmentHeaders(options: {
  mimeType: string | null | undefined;
  originalName: string;
  inline: boolean;
}): Record<string, string> {
  const filename = path.basename(options.originalName);
  const mimeType = normalizeMimeType(options.mimeType);
  const isInlineSafe = INLINE_SAFE_MIME_TYPES.has(mimeType);

  return {
    "Content-Type": isInlineSafe ? mimeType : "application/octet-stream",
    "Content-Disposition": `${
      options.inline && isInlineSafe ? "inline" : "attachment"
    }; filename="${encodeURIComponent(filename)}"`,
    "Cache-Control": "private, max-age=0, no-store",
    "X-Content-Type-Options": "nosniff",
  };
}
