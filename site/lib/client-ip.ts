/**
 * The visitor's address, for rate limits. The start of X-Forwarded-For is whatever the visitor chose to send,
 * so it is never used. On a host behind a known proxy, CLIENT_IP_HEADER names the header that proxy always
 * overwrites (cf-connecting-ip on Render). Without it, the last X-Forwarded-For entry is the nearest proxy's.
 */
export function clientIp(headers: Pick<Headers, "get">, env: Record<string, string | undefined> = process.env): string {
  const trusted = env.CLIENT_IP_HEADER?.trim();
  if (trusted) return headers.get(trusted)?.trim() || "unknown";
  return headers.get("x-forwarded-for")?.split(",").pop()?.trim() || "unknown";
}
