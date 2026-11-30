// @vitest-environment node
import { test, expect } from "vitest";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";

process.env.PEAK_DB_URL = "file:" + join(mkdtempSync(join(tmpdir(), "peak-backup-")), "test.db").replace(/\\/g, "/");
const repo = await import("@/lib/repo");
const { cairoNow, runBackup, toPrune, lastBackups } = await import("@/lib/backup");

/** An in-memory stand-in for the bucket. */
function fakeBucket() {
  const store = new Map<string, Buffer>();
  return {
    store,
    async putFile(path: string, file: string) {
      store.set(path, readFileSync(file));
      return store.get(path)!.length;
    },
    async list(prefix: string) {
      return [...store.keys()].filter((k) => k.startsWith(prefix)).map((key) => ({ key, size: store.get(key)!.length, modified: "" }));
    },
    async remove(path: string) {
      store.delete(path);
    },
  };
}

test("Cairo time decides the backup day", () => {
  expect(cairoNow(new Date("2026-10-23T22:30:00Z"))).toEqual({ day: "2026-10-24", hour: 1 });
});

test("a backup is a compressed, complete copy of the database", async () => {
  await repo.createUser({ email: "backup@example.com", name: "Backup Test", passwordHash: "x", role: "student" });
  const bucket = fakeBucket();
  const res = await runBackup(new Date("2026-10-24T01:30:00Z"), bucket);
  expect(res).toMatchObject({ ok: true, key: "backups/daily/peak-2026-10-24.db.gz" });
  const db = gunzipSync(bucket.store.get("backups/daily/peak-2026-10-24.db.gz")!);
  expect(db.subarray(0, 15).toString()).toBe("SQLite format 3");
  // marked as WAL mode, which Turso requires to restore from it
  expect([db[18], db[19]]).toEqual([2, 2]);
  expect(db.includes(Buffer.from("backup@example.com"))).toBe(true);
  expect((await lastBackups(1))[0]).toMatchObject({ ok: true, key: "backups/daily/peak-2026-10-24.db.gz" });
});

test("the first of the month also keeps a monthly copy", async () => {
  const bucket = fakeBucket();
  await runBackup(new Date("2026-11-01T02:00:00Z"), bucket);
  expect([...bucket.store.keys()].sort()).toEqual(["backups/daily/peak-2026-11-01.db.gz", "backups/monthly/peak-2026-11.db.gz"]);
});

test("old copies are pruned to 30 daily and 12 monthly", () => {
  const days = Array.from({ length: 35 }, (_, i) => `backups/daily/peak-2026-09-${String(i + 1).padStart(2, "0")}.db.gz`);
  const months = Array.from({ length: 14 }, (_, i) => `backups/monthly/peak-${2025 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, "0")}.db.gz`);
  const gone = toPrune([...days, ...months]);
  expect(gone.filter((k) => k.includes("daily"))).toHaveLength(5);
  expect(gone).toContain("backups/daily/peak-2026-09-01.db.gz");
  expect(gone).not.toContain("backups/daily/peak-2026-09-35.db.gz");
  expect(gone.filter((k) => k.includes("monthly"))).toEqual(["backups/monthly/peak-2025-02.db.gz", "backups/monthly/peak-2025-01.db.gz"]);
});

test("without a bucket, backups say they are off instead of failing silently", async () => {
  expect(await runBackup(new Date(), null)).toEqual({ ok: false, error: "Backups are off: the R2 variables are not set." });
});
