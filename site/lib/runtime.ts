/**
 * True when the site runs on Cloudflare Workers (deployed with OpenNext), false on Node (local dev, tests, Render).
 * Workers have no lasting disk and no background timers, so a few features switch path on this.
 */
export function onWorkers(): boolean {
  return typeof navigator !== "undefined" && navigator.userAgent === "Cloudflare-Workers";
}
