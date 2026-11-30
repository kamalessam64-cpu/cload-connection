/**
 * The Cloudflare Worker entry: the Next.js site built by OpenNext, plus a nightly Cron Trigger that asks the
 * site to take the database backup (Workers keep no timers between requests).
 */
import { default as site } from "./.open-next/worker.js";

type Env = { CRON_SECRET?: string; SITE_URL?: string; [k: string]: unknown };

const worker = {
  fetch: site.fetch,
  async scheduled(_event: unknown, env: Env, ctx: { waitUntil(p: Promise<unknown>): void }) {
    if (!env.CRON_SECRET) return;
    const req = new Request(`${env.SITE_URL ?? "https://example.com"}/api/cron/backup`, { method: "POST", headers: { "x-cron-secret": env.CRON_SECRET } });
    ctx.waitUntil(site.fetch(req, env, ctx));
  },
};

export default worker;

// OpenNext's Durable Objects, re-exported so wrangler finds them if a cache is turned on later
export { DOQueueHandler, DOShardedTagCache, BucketCachePurge } from "./.open-next/worker.js";
