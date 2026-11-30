/**
 * Runs once when the server starts. Warns when data is not on permanent storage, and checks every
 * ten minutes whether tonight's database backup is due (it is a no-op until the R2 variables are set).
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  // Cloudflare Workers keep no timers between requests: there a Cron Trigger calls /api/cron/backup instead
  const { onWorkers } = await import("./lib/runtime");
  if (onWorkers()) return;
  const { warnAboutStorage } = await import("./lib/storage-health");
  warnAboutStorage();
  const { backupIfDue } = await import("./lib/backup");
  const tick = () => backupIfDue().catch((e) => console.error("[peak] backup check failed", e));
  setInterval(tick, 10 * 60_000).unref();
  setTimeout(tick, 60_000).unref();
}
