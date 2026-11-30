import { extname } from "node:path";
import { Readable } from "node:stream";
import { createMedia, type MediaRow } from "./repo";
import { files } from "./storage";
import { VIDEO_TYPES } from "./video";

export type VideoUpload = { ok: true; mediaId: number } | { ok: false; status: number; error: "type" | "size" | "empty" | "failed" };

/**
 * Streams a video sent as the raw request body (name in x-filename) straight to storage, so large clips
 * never sit whole in memory. Phone formats (MP4, MOV, WebM, 3GP) are accepted as they are.
 */
export async function storeVideoUpload(req: Request, kind: Extract<MediaRow["kind"], "demo" | "checkin-video">, maxMb: number, userId: number): Promise<VideoUpload> {
  const mime = (req.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
  if (!VIDEO_TYPES.test(mime)) return { ok: false, status: 415, error: "type" };
  const max = maxMb * 1024 * 1024;
  if (Number(req.headers.get("content-length") ?? 0) > max) return { ok: false, status: 413, error: "size" };
  if (!req.body) return { ok: false, status: 400, error: "empty" };
  const name = decodeURIComponent(req.headers.get("x-filename") ?? "video.mp4").replace(/[^\p{L}\p{N} ._-]/gu, "").slice(0, 120) || "video.mp4";
  try {
    const { key, size } = await files().put(Readable.fromWeb(req.body as never), { ext: extname(name) || ".mp4", maxBytes: max, contentType: mime });
    if (size === 0) {
      await files().remove(key);
      return { ok: false, status: 400, error: "empty" };
    }
    const media = await createMedia({ kind, originalName: name, mime, size, storageKey: key, createdBy: userId });
    return { ok: true, mediaId: media.id };
  } catch (e) {
    const tooLarge = e instanceof Error && /too large/i.test(e.message);
    return { ok: false, status: tooLarge ? 413 : 500, error: tooLarge ? "size" : "failed" };
  }
}
