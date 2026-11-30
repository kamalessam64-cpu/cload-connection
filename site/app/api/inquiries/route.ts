import { notifyOwner } from "@/lib/email";
import { createDedupe, submitInquiry, type InquiryInput, type InquiryRow } from "@/lib/inquiries";
import { getItems } from "@/lib/content";
import { createInquiry } from "@/lib/repo";
import { clientIp } from "@/lib/client-ip";
import { limiter, RULES } from "@/lib/rate-limit";
import { readBody } from "@/lib/read-body";

const seen = createDedupe(60_000);
/** A long message with room to spare; nothing a person types comes close. */
const MAX_BYTES = 32 * 1024;

async function insert(row: InquiryRow) {
  await createInquiry(row);
}

/** Email is optional: without RESEND_API_KEY the inquiry still lands in the admin inbox. */
async function notify(row: InquiryRow) {
  if (process.env.RESEND_API_KEY && process.env.OWNER_EMAIL) await notifyOwner(row);
}

export async function POST(req: Request) {
  if (!limiter().take([[`inquiry-ip:${clientIp(req.headers)}`, RULES.inquiryIp], ["inquiry-site", RULES.inquirySite]])) return Response.json({ ok: false, reason: "unavailable" }, { status: 429 });

  const bytes = await readBody(req, MAX_BYTES);
  if (!bytes) return Response.json({ ok: false, reason: "invalid" }, { status: 413 });
  let body: InquiryInput;
  try {
    body = JSON.parse(new TextDecoder().decode(bytes)) as InquiryInput;
  } catch {
    return Response.json({ ok: false, reason: "invalid" }, { status: 400 });
  }

  const branches = (await getItems("branches")).map((b) => b.id);
  const result = await submitInquiry(body, { insert, notify, seen, branches });
  const status = result.ok ? 200 : result.reason === "invalid" ? 400 : 503;
  return Response.json(result, { status });
}
