const BASE = "https://peak.invalid";

/**
 * Only paths on this site are allowed as the page to open after signing in. The value is read the way a
 * browser reads it, because browsers treat "/\evil.example" and a "/" followed by a tab as links to other sites.
 */
export function safeNext(next: unknown, fallback: string): string {
  if (typeof next !== "string" || !next.startsWith("/")) return fallback;
  try {
    const u = new URL(next, BASE);
    return u.origin === BASE ? `${u.pathname}${u.search}${u.hash}` : fallback;
  } catch {
    return fallback;
  }
}

export const safeLocale = (v: unknown) => (v === "ar" ? "ar" : "en");
