/**
 * Limits on how often something can be done, kept in this server's memory. The site runs as one process, so
 * one shared counter is enough; a restart clears it. The number of remembered keys is capped so that the
 * limiter itself cannot be used to fill the memory.
 */

export type Rule = { max: number; windowMs: number };
export type Check = [key: string, rule: Rule];

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

export const RULES = {
  // wrong passwords: per address, per address and account, and per account from anywhere
  loginIp: { max: 30, windowMs: 15 * MINUTE },
  loginPair: { max: 8, windowMs: 15 * MINUTE },
  loginAccount: { max: 50, windowMs: 15 * MINUTE },
  signupIp: { max: 10, windowMs: HOUR },
  signupSite: { max: 100, windowMs: HOUR },
  resetIp: { max: 10, windowMs: HOUR },
  resetSite: { max: 100, windowMs: HOUR },
  inquiryIp: { max: 5, windowMs: 10 * MINUTE },
  inquirySite: { max: 60, windowMs: HOUR },
  applicationIp: { max: 5, windowMs: HOUR },
  applicationSite: { max: 40, windowMs: HOUR },
  // at most 5.2 million rows a month even under attack, inside the free database's write allowance
  trackIp: { max: 40, windowMs: MINUTE },
  trackSite: { max: 120, windowMs: MINUTE },
} as const satisfies Record<string, Rule>;

const MAX_KEYS = 20_000;

/** The browser tests sign up and sign in far more often than any person, so they raise every limit. */
const scale = () => Number(process.env.PEAK_RATE_LIMIT_SCALE) || 1;

export function createLimiter(maxKeys = MAX_KEYS) {
  const hits = new Map<string, number[]>();
  const recent = (key: string, windowMs: number, now: number) => (hits.get(key) ?? []).filter((t) => now - t < windowMs);

  return {
    /** True and counted when every check has room; false and counted nowhere when any of them is full. */
    take(checks: Check[], now = Date.now()): boolean {
      if (checks.some(([key, rule]) => recent(key, rule.windowMs, now).length >= rule.max * scale())) return false;
      for (const [key, rule] of checks) {
        const list = recent(key, rule.windowMs, now);
        list.push(now);
        // re-inserting keeps the map in last-used order, so the oldest key goes first when it is full
        hits.delete(key);
        hits.set(key, list);
        if (hits.size > maxKeys) hits.delete(hits.keys().next().value as string);
      }
      return true;
    },
    /** Takes back the latest count, for an attempt that turned out to be fine. */
    release(checks: Check[]) {
      for (const [key] of checks) hits.get(key)?.pop();
    },
    size: () => hits.size,
  };
}

// one set of counters for the whole server, even when Next.js bundles a route and an action separately
type Shared = { limiter?: ReturnType<typeof createLimiter>; running?: number; waiting?: (() => void)[] };
const shared: Shared = ((globalThis as unknown as { __peakLimits?: Shared }).__peakLimits ??= {});

export const limiter = () => (shared.limiter ??= createLimiter());

const PASSWORD_SLOTS = 2;
const PASSWORD_QUEUE = 16;

/**
 * Checking a password is slow on purpose, so only a couple run at once and the rest of the site stays
 * responsive during a flood of guesses. Returns null when too many are already waiting.
 */
export async function withPasswordSlot<T>(fn: () => Promise<T>): Promise<T | null> {
  const queue = (shared.waiting ??= []);
  shared.running ??= 0;
  if (shared.running >= PASSWORD_SLOTS) {
    if (queue.length >= PASSWORD_QUEUE) return null;
    await new Promise<void>((resolve) => queue.push(resolve));
  } else {
    shared.running++;
  }
  try {
    return await fn();
  } finally {
    // the slot passes straight to the next in line, or is given back when nobody waits
    const next = queue.shift();
    if (next) next();
    else shared.running--;
  }
}

/**
 * Takes a count from the limiter that fits where the site runs: this server's memory on a single server, the
 * database on Cloudflare (many servers). Returns a function that gives the count back.
 */
export async function takeLimit(checks: Check[]): Promise<{ ok: boolean; release: () => Promise<void> }> {
  const { onWorkers } = await import("./runtime");
  if (onWorkers()) {
    const { takeShared, releaseShared } = await import("./rate-limit-db");
    const ok = await takeShared(checks);
    return { ok, release: () => releaseShared(checks) };
  }
  const ok = limiter().take(checks);
  return { ok, release: async () => limiter().release(checks) };
}
