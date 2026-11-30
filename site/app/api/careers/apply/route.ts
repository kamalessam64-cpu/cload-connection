import { Readable } from "node:stream";
import { checkApplication, type FieldError } from "@/lib/applications";
import { getOpenJob } from "@/lib/content";
import { notifyApplication } from "@/lib/email";
import { CV_MAX_BYTES, cvType } from "@/lib/people";
import { createApplication, createMedia } from "@/lib/repo";
import { files } from "@/lib/storage";
import { clientIp } from "@/lib/client-ip";
import { limiter, RULES } from "@/lib/rate-limit";
import { readForm } from "@/lib/read-body";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const fail = (errors: FieldError[] | "busy" | "closed", status = 400) => Response.json({ ok: false, errors }, { status });

/** Receives a job application with its CV (PDF or Word, up to 5 MB). The CV is stored privately. */
export async function POST(req: Request) {
  // at most 5 applications per hour from one address, so the form cannot be used to flood the inbox
  if (!limiter().take([[`application-ip:${clientIp(req.headers)}`, RULES.applicationIp], ["application-site", RULES.applicationSite]])) return fail("busy", 429);
  const form = await readForm(req, CV_MAX_BYTES + 64 * 1024);
  if (!form) return fail(["cv"], 413);
  // honeypot: hidden from people, filled in by bots
  if (form.get("website")) return Response.json({ ok: true });

  const checked = checkApplication((k) => form.get(k));
  const cv = form.get("cv");
  const file = cv instanceof File && cv.size > 0 ? cv : null;
  const errors = checked.ok ? [] : [...checked.errors];
  let type: ReturnType<typeof cvType> = null;
  let bytes: Uint8Array | null = null;
  if (!file || file.size > CV_MAX_BYTES) errors.push("cv");
  else {
    bytes = new Uint8Array(await file.arrayBuffer());
    type = cvType(bytes.subarray(0, 8));
    if (!type) errors.push("cv");
  }
  if (errors.length || !checked.ok || !bytes || !type) return fail(errors);

  const jobId = String(form.get("jobId") ?? "");
  const job = jobId ? await getOpenJob(jobId) : undefined;
  if (jobId && !job) return fail("closed", 410);

  const { key, size } = await files().put(Readable.from(Buffer.from(bytes)), { ext: type.ext, contentType: type.mime, maxBytes: CV_MAX_BYTES });
  const safeName = `CV - ${checked.data.name}`.replace(/[^\p{L}\p{N} ._-]/gu, "").slice(0, 80) + type.ext;
  const media = await createMedia({ kind: "cv", originalName: safeName, mime: type.mime, size, storageKey: key, createdBy: null });
  const app = await createApplication({
    ...checked.data,
    jobId,
    jobTitle: job ? job.title.en : "",
    cvMediaId: media.id,
    locale: String(form.get("locale") ?? "en") === "ar" ? "ar" : "en",
  });
  try {
    await notifyApplication({ ...checked.data, jobTitle: app.jobTitle, id: app.id });
  } catch {
    // the application is saved either way; email is a convenience
  }
  return Response.json({ ok: true });
}
