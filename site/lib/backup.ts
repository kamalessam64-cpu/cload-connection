import { createReadStream, createWriteStream, statSync } from "node:fs";
import { open, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pipeline } from "node:stream/promises";
import { createGzip } from "node:zlib";
import { createClient, type Client, type InValue } from "@libsql/client";
import { ensureBooted } from "./boot";
import { db, dbUrl } from "./db";
import { r2Bucket, r2Config } from "./storage";
import { onWorkers } from "./runtime";
import { dumpSql, gzip } from "./backup-sql";

/**
 * Nightly database backups to the private R2 bucket (under backups/). A database file is copied with
 * VACUUM INTO; a hosted database (Turso) is read table by table into a new file. The copy is compressed and
 * uploaded while the site keeps running. 30 daily and 12 monthly copies are kept.
 * Uploaded files are not copied: they already live in R2, which stores every file redundantly.
 */

export const KEEP = { daily: 30, monthly: 12 } as const;
type Bucket = Pick<ReturnType<typeof r2Bucket>, "putFile" | "list" | "remove"> & Partial<Pick<ReturnType<typeof r2Bucket>, "putBytes">>;
export type BackupResult = { ok: true; key: string; size: number; removed: string[] } | { ok: false; error: string };

async function run(sql: string, args: InValue[] = []) {
  await ensureBooted();
  return (await db()).execute({ sql, args });
}

/** Cairo calendar day and hour, since backups run at night Peak time. */
export function cairoNow(now = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" }).formatToParts(now).map((x) => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour) };
}

/** Which old copies to delete: everything past the newest 30 daily and 12 monthly. */
export function toPrune(keys: string[]): string[] {
  const old = (prefix: string, keep: number) =>
    keys
      .filter((k) => k.startsWith(prefix))
      .sort()
      .reverse()
      .slice(keep);
  return [...old("backups/daily/", KEEP.daily), ...old("backups/monthly/", KEEP.monthly)];
}

async function record(ok: boolean, key: string, size: number, error = "") {
  await run("INSERT INTO backup_runs (ok, object_key, size, error) VALUES (?, ?, ?, ?)", [ok ? 1 : 0, key, size, error.slice(0, 500)]);
}

export async function lastBackups(limit = 10): Promise<{ at: string; ok: boolean; key: string; size: number; error: string }[]> {
  return (await run("SELECT * FROM backup_runs ORDER BY id DESC LIMIT ?", [limit])).rows.map((r) => ({ at: String(r.created_at), ok: Boolean(Number(r.ok)), key: String(r.object_key), size: Number(r.size), error: String(r.error ?? "") }));
}

const PAGE = 500;
const quoted = (name: unknown) => `"${String(name).replace(/"/g, '""')}"`;

/**
 * Copies every table of a hosted database into a new SQLite file, page by page so a large table never sits
 * whole in memory. It runs at night when the site is quiet; a row written during the copy may be left out.
 */
export async function copyDatabase(source: Client, path: string) {
  const target = createClient({ url: `file:${path.replace(/\\/g, "/")}` });
  try {
    const objects = (await source.execute("SELECT type, name, sql FROM sqlite_master WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%' AND name NOT LIKE 'libsql_%' AND name NOT LIKE '_litestream_%'")).rows;
    for (const table of objects.filter((o) => o.type === "table")) {
      await target.execute(String(table.sql));
      let last = -1;
      for (;;) {
        const page = await source.execute({ sql: `SELECT rowid AS __rowid, * FROM ${quoted(table.name)} WHERE rowid > ? ORDER BY rowid LIMIT ${PAGE}`, args: [last] });
        if (page.rows.length === 0) break;
        const marks = page.columns.slice(1).map(() => "?").join(",");
        await target.batch(page.rows.map((row) => ({ sql: `INSERT INTO ${quoted(table.name)} VALUES (${marks})`, args: page.columns.slice(1).map((_, i) => row[i + 1] as InValue) })), "write");
        last = Number(page.rows[page.rows.length - 1][0]);
      }
    }
    for (const other of objects.filter((o) => o.type !== "table")) await target.execute(String(other.sql));
  } finally {
    target.close();
  }
}

/**
 * Turso only accepts a file marked as WAL mode with an empty log. A fresh copy has no log, so setting the two
 * version bytes in the SQLite header (offsets 18 and 19, value 2) is all that takes.
 */
async function readyForRestore(path: string) {
  const file = await open(path, "r+");
  try {
    await file.write(Buffer.from([2, 2]), 0, 2, 18);
  } finally {
    await file.close();
  }
}

export type BackupFile = { gz: string; size: number; discard: () => Promise<void> };

/** One compressed copy of the database in a temporary folder. The caller must call discard when done. */
export async function buildBackupFile(now = new Date()): Promise<BackupFile> {
  const snap = join(tmpdir(), `peak-snap-${now.getTime()}-${Math.random().toString(36).slice(2, 8)}.db`);
  const gz = `${snap}.gz`;
  const discard = async () => {
    for (const f of [snap, gz]) await rm(f, { force: true });
  };
  try {
    if (dbUrl().startsWith("file:")) await run(`VACUUM INTO '${snap.replace(/'/g, "''")}'`);
    else {
      await ensureBooted();
      await copyDatabase(await db(), snap);
    }
    await readyForRestore(snap);
    await pipeline(createReadStream(snap), createGzip({ level: 9 }), createWriteStream(gz));
    return { gz, size: statSync(gz).size, discard };
  } catch (e) {
    await discard();
    throw e;
  }
}

export function backupBucket(): Bucket | null {
  const cfg = r2Config();
  return cfg ? r2Bucket(cfg) : null;
}

/** Takes one backup now. bucket is passed in by tests; by default it is the R2 bucket. */
export async function runBackup(now = new Date(), bucket: Bucket | null = backupBucket()): Promise<BackupResult> {
  if (!bucket) return { ok: false, error: "Backups are off: the R2 variables are not set." };
  const { day } = cairoNow(now);
  if (onWorkers()) return runSqlBackup(day, bucket);
  const key = `backups/daily/peak-${day}.db.gz`;
  let file: BackupFile | undefined;
  try {
    file = await buildBackupFile(now);
    const { gz, size } = file;
    await bucket.putFile(key, gz, "application/gzip");
    if (day.endsWith("-01")) await bucket.putFile(`backups/monthly/peak-${day.slice(0, 7)}.db.gz`, gz, "application/gzip");
    const removed = toPrune((await bucket.list("backups/")).map((o) => o.key));
    for (const k of removed) await bucket.remove(k);
    await record(true, key, size);
    return { ok: true, key, size, removed };
  } catch (e) {
    const error = e instanceof Error ? e.message : String(e);
    await record(false, key, 0, error).catch(() => {});
    return { ok: false, error };
  } finally {
    await file?.discard();
  }
}

/** The Cloudflare Workers backup: no disk there, so the copy is an SQL file built in memory. */
async function runSqlBackup(day: string, bucket: Bucket): Promise<BackupResult> {
  const key = `backups/daily/peak-${day}.sql.gz`;
  try {
    if (!bucket.putBytes) throw new Error("This bucket cannot take in-memory uploads");
    await ensureBooted();
    const gz = await gzip(await dumpSql(await db()));
    await bucket.putBytes(key, gz, "application/gzip");
    if (day.endsWith("-01")) await bucket.putBytes(`backups/monthly/peak-${day.slice(0, 7)}.sql.gz`, gz, "application/gzip");
    const removed = toPrune((await bucket.list("backups/")).map((o) => o.key));
    for (const k of removed) await bucket.remove(k);
    await record(true, key, gz.length);
    return { ok: true, key, size: gz.length, removed };
  } catch (e) {
    const error = e instanceof Error ? e.message : String(e);
    await record(false, key, 0, error).catch(() => {});
    return { ok: false, error };
  }
}

let busy = false;

/** Called every few minutes by the server: after 03:00 Cairo time, takes today's backup once. */
export async function backupIfDue(now = new Date()) {
  if (busy || !backupBucket()) return;
  const { day, hour } = cairoNow(now);
  if (hour < 3) return;
  const done = (await lastBackups(5)).some((b) => b.ok && b.key.includes(`peak-${day}`));
  if (done) return;
  busy = true;
  try {
    const res = await runBackup(now);
    if (!res.ok) console.error(`[peak] backup failed: ${res.error}`);
  } finally {
    busy = false;
  }
}
