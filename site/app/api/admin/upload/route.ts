import { Readable } from "node:stream";
import { extname } from "node:path";
import { getCurrentUser } from "@/lib/auth";
import { createMedia } from "@/lib/repo";
import { files } from "@/lib/storage";
import { UPLOAD_KINDS, cleanFileName, isUploadKind } from "@/lib/upload-kinds";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Streams one file to storage. Body is the raw file; the name travels in the x-filename header. */
export async function PUT(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") return Response.json({ error: "Not allowed" }, { status: 403 });

  const kind = new URL(req.url).searchParams.get("kind");
  if (!isUploadKind(kind)) return Response.json({ error: "Unknown kind" }, { status: 400 });

  let raw = "upload";
  try {
    raw = decodeURIComponent(req.headers.get("x-filename") ?? "upload");
  } catch {}
  const name = cleanFileName(raw);
  const mime = (req.headers.get("content-type") ?? "application/octet-stream").split(";")[0].trim().toLowerCase();
  if (!UPLOAD_KINDS[kind].mime.test(mime)) return Response.json({ error: `A ${kind} file is expected` }, { status: 415 });
  if (!req.body) return Response.json({ error: "Empty body" }, { status: 400 });
  const maxBytes = UPLOAD_KINDS[kind].maxMb * 1024 * 1024;
  const declared = Number(req.headers.get("content-length") ?? NaN);
  if (declared > maxBytes) return Response.json({ error: "File is too large" }, { status: 413 });

  try {
    const { key, size } = await files().put(Readable.fromWeb(req.body as never), {
      ext: extname(name),
      contentType: mime,
      maxBytes,
      length: Number.isFinite(declared) && declared > 0 ? declared : undefined,
    });
    const media = await createMedia({ kind, originalName: name, mime, size, storageKey: key, createdBy: user.id });
    return Response.json({ id: media.id, name, size, kind });
  } catch (e) {
    const tooLarge = e instanceof Error && /too large/i.test(e.message);
    return Response.json({ error: tooLarge ? "File is too large" : "Upload failed" }, { status: tooLarge ? 413 : 500 });
  }
}
