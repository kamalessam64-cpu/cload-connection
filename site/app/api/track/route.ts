import { cleanPath, deviceOf, isBot, referrerHost, visitorId } from "@/lib/people";
import { recordView } from "@/lib/repo";
import { clientIp } from "@/lib/client-ip";
import { limiter, RULES } from "@/lib/rate-limit";
import { readBody } from "@/lib/read-body";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BYTES = 2048;

/**
 * Counts one page view. No cookies, no stored IP address: the visitor id is a one-way daily hash,
 * the referrer is reduced to its host, and query strings are dropped.
 */
export async function POST(req: Request) {
  const ua = req.headers.get("user-agent") ?? "";
  if (isBot(ua) || req.headers.get("dnt") === "1" || req.headers.get("sec-gpc") === "1") return new Response(null, { status: 204 });
  // past the limit a view is simply not counted: statistics must never be able to use up the database
  const ip = clientIp(req.headers);
  if (!limiter().take([[`track-ip:${ip}`, RULES.trackIp], ["track-site", RULES.trackSite]])) return new Response(null, { status: 204 });
  const bytes = await readBody(req, MAX_BYTES);
  if (!bytes) return new Response(null, { status: 413 });
  let body: { path?: unknown; ref?: unknown };
  try {
    body = JSON.parse(new TextDecoder().decode(bytes)) as { path?: unknown; ref?: unknown };
  } catch {
    return new Response(null, { status: 400 });
  }
  const path = cleanPath(body.path);
  if (!path || !/^\/(en|ar)(\/|$)/.test(path)) return new Response(null, { status: 204 });
  const day = new Date().toISOString().slice(0, 10);
  const host = new URL(req.url).hostname;
  const locale = path.startsWith("/ar") ? "ar" : path.startsWith("/en") ? "en" : "";
  await recordView({
    day,
    path,
    referrer: referrerHost(body.ref, host),
    visitor: visitorId(process.env.AUTH_SECRET ?? "dev-only-secret", day, ip, ua),
    device: deviceOf(ua),
    locale,
  });
  return new Response(null, { status: 204 });
}
