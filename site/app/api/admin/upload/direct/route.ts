import { randomUUID } from "node:crypto";
import { extname } from "node:path";
import { getCurrentUser } from "@/lib/auth";
import { cleanExt, r2Bucket, r2Config } from "@/lib/storage";
import { UPLOAD_KINDS, cleanFileName, isUploadKind } from "@/lib/upload-kinds";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Step 1 of a direct upload: hands the admin's browser a 15-minute link to put one file straight into the
 * private R2 bucket. Big course videos go this way, since Cloudflare caps what can pass through the site at 100 MB.
 * Answers { direct: false } when no bucket is set, and the browser then uploads through the site as before.
 */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") return Response.json({ error: "Not allowed" }, { status: 403 });
  const cfg = r2Config();
  if (!cfg) return Response.json({ direct: false });

  const body = (await req.json().catch(() => ({}))) as { kind?: string; name?: string; type?: string; size?: number };
  if (!isUploadKind(body.kind)) return Response.json({ error: "Unknown kind" }, { status: 400 });
  const mime = String(body.type ?? "").split(";")[0].trim().toLowerCase() || "application/octet-stream";
  if (!UPLOAD_KINDS[body.kind].mime.test(mime)) return Response.json({ error: `A ${body.kind} file is expected` }, { status: 415 });
  const size = Number(body.size);
  if (!Number.isFinite(size) || size <= 0) return Response.json({ error: "Empty file" }, { status: 400 });
  if (size > UPLOAD_KINDS[body.kind].maxMb * 1024 * 1024) return Response.json({ error: "File is too large" }, { status: 413 });

  const name = cleanFileName(String(body.name ?? ""));
  const key = `${randomUUID()}${cleanExt(extname(name))}`;
  const url = await r2Bucket(cfg).signedPutUrl(key, 15 * 60, mime);
  return Response.json({ direct: true, url, key });
}
