import { db } from "./db";
import type { Check } from "./rate-limit";

/**
 * The same limits as lib/rate-limit.ts, counted in the database. On Cloudflare the site runs on many servers at
 * once, each with its own memory, so limits that guard passwords are kept here where every server sees them.
 */
const scale = () => Number(process.env.PEAK_RATE_LIMIT_SCALE) || 1;

export async function takeShared(checks: Check[], now = Date.now()): Promise<boolean> {
  const client = await db();
  for (const [key, rule] of checks) {
    const r = await client.execute({ sql: "SELECT COUNT(*) AS n FROM rate_hits WHERE key = ? AND at > ?", args: [key, now - rule.windowMs] });
    if (Number(r.rows[0]?.n ?? 0) >= rule.max * scale()) return false;
  }
  await client.batch(checks.map(([key]) => ({ sql: "INSERT INTO rate_hits (key, at) VALUES (?, ?)", args: [key, now] })), "write");
  // tidy up now and then: nothing is limited for longer than a day
  if (Math.random() < 0.02) await client.execute({ sql: "DELETE FROM rate_hits WHERE at < ?", args: [now - 86_400_000] });
  return true;
}

export async function releaseShared(checks: Check[]) {
  const client = await db();
  await client.batch(
    checks.map(([key]) => ({ sql: "DELETE FROM rate_hits WHERE rowid = (SELECT rowid FROM rate_hits WHERE key = ? ORDER BY at DESC LIMIT 1)", args: [key] })),
    "write",
  );
}
