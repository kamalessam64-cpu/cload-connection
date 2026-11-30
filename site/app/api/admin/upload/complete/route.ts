import { getCurrentUser } from "@/lib/auth";
import { createMedia } from "@/lib/repo";
import { KEY, r2Bucket, r2Config } from "@/lib/storage";
import { UPLOAD_KINDS, cleanFileName, isUploadKind } from "@/lib/upload-kinds";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Step 2 of a direct upload: checks the file really is in the bucket and within the size limit, then records it. */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") return Response.json({ error: "Not allowed" }, { status: 403 });
  const cfg = r2Config();
  if (!cfg) return Response.json({ error: "Storage is not set up" }, { status: 400 });

  const body = (await req.json().catch(() => ({}))) as { kind?: string; key?: string; name?: string; type?: string };
  if (!isUploadKind(body.kind)) return Response.json({ error: "Unknown kind" }, { status: 400 });
  const key = String(body.key ?? "");
  if (!KEY.test(key)) return Response.json({ error: "Invalid key" }, { status: 400 });
  const mime = String(body.type ?? "").split(";")[0].trim().toLowerCase() || "application/octet-stream";
  if (!UPLOAD_KINDS[body.kind].mime.test(mime)) return Response.json({ error: `A ${body.kind} file is expected` }, { status: 415 });

  const bucket = r2Bucket(cfg);
  let size = 0;
  try {
    size = await bucket.head(key);
  } catch {
    return Response.json({ error: "The upload did not arrive. Please try again." }, { status: 400 });
  }
  if (size === 0 || size > UPLOAD_KINDS[body.kind].maxMb * 1024 * 1024) {
    await bucket.remove(key).catch(() => {});
    return Response.json({ error: size === 0 ? "Empty file" : "File is too large" }, { status: size === 0 ? 400 : 413 });
  }
  const name = cleanFileName(String(body.name ?? ""));
  const media = await createMedia({ kind: body.kind, originalName: name, mime, size, storageKey: key, createdBy: user.id });
  return Response.json({ id: media.id, name, size, kind: body.kind });
}
