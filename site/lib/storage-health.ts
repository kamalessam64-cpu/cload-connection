import { resolve, sep } from "node:path";
import { r2Config } from "./storage";

export type StorageStatus = { database: "volume" | "hosted" | "temporary"; files: "r2" | "local"; problems: ("database" | "files")[] };

/**
 * Where data lives, and whether it survives a redeploy. Hosts such as Render and Railway wipe the app's own
 * disk on every update; only a hosted database (Turso), an attached volume (RAILWAY_VOLUME_MOUNT_PATH) and
 * R2-style file storage last. Development never warns.
 */
export function storageStatus(env: Record<string, string | undefined> = process.env): StorageStatus {
  const url = env.PEAK_DB_URL ?? env.TURSO_DATABASE_URL ?? "file:./data/peak.db";
  const volume = env.RAILWAY_VOLUME_MOUNT_PATH ?? env.PEAK_DATA_DIR;
  let database: StorageStatus["database"] = "temporary";
  if (!url.startsWith("file:")) database = "hosted";
  else if (volume) {
    const file = resolve(url.slice("file:".length));
    const dir = resolve(volume);
    if (file === dir || file.startsWith(dir + sep)) database = "volume";
  }
  const files = r2Config(env) ? "r2" : "local";
  const production = env.NODE_ENV === "production" && !env.PEAK_ALLOW_TEMPORARY_STORAGE;
  const problems: StorageStatus["problems"] = [];
  if (production && database === "temporary") problems.push("database");
  if (production && files === "local") problems.push("files");
  return { database, files, problems };
}

let warned = false;

/** Logs once per server start when data would be lost on the next update. */
export function warnAboutStorage() {
  if (warned) return;
  warned = true;
  const s = storageStatus();
  if (s.problems.includes("database")) console.error("[peak] WARNING: the database is on the server disk and is lost on the next deploy. Set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN (or PEAK_DB_URL on a mounted volume).");
  if (s.problems.includes("files")) console.error("[peak] WARNING: uploads are on the server disk and are lost on the next deploy. Set the R2_* variables (Cloudflare R2 or any S3-compatible storage).");
}
