import { timingSafeEqual } from "node:crypto";
import { backupIfDue } from "@/lib/backup";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Called by the Cloudflare Cron Trigger (see worker.ts), since Workers keep no timers between requests.
 * Needs the CRON_SECRET in the x-cron-secret header; takes tonight's backup once, after 03:00 Cairo time.
 */
export async function POST(req: Request) {
  const secret = process.env.CRON_SECRET ?? "";
  const given = req.headers.get("x-cron-secret") ?? "";
  const ok = secret.length >= 16 && given.length === secret.length && timingSafeEqual(Buffer.from(given), Buffer.from(secret));
  if (!ok) return new Response("Not allowed", { status: 403 });
  await backupIfDue();
  return Response.json({ ok: true });
}
