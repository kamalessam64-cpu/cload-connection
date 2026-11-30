// @vitest-environment node
import { test, expect, beforeAll, afterAll } from "vitest";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { Readable } from "node:stream";
import { r2Bucket, r2Config, r2Storage } from "@/lib/storage";
import { storageStatus } from "@/lib/storage-health";

// A tiny stand-in for the R2 (S3) API: enough to check what the storage layer sends and reads back.
const objects = new Map<string, { body: Buffer; type: string }>();
const seen: { method: string; auth: boolean; sha?: string }[] = [];
let server: Server;
let endpoint = "";

beforeAll(async () => {
  server = createServer(async (req, res) => {
    const u = new URL(req.url!, "http://x");
    const key = decodeURIComponent(u.pathname.replace(/^\/bucket\/?/, ""));
    seen.push({ method: req.method!, auth: String(req.headers.authorization ?? "").startsWith("AWS4-HMAC-SHA256"), sha: req.headers["x-amz-content-sha256"] as string });
    if (req.method === "PUT") {
      const chunks: Buffer[] = [];
      for await (const c of req) chunks.push(c as Buffer);
      objects.set(key, { body: Buffer.concat(chunks), type: String(req.headers["content-type"]) });
      return res.writeHead(200).end();
    }
    if (u.searchParams.get("list-type") === "2") {
      const prefix = u.searchParams.get("prefix") ?? "";
      const items = [...objects.entries()].filter(([k]) => k.startsWith(prefix));
      res.writeHead(200, { "content-type": "application/xml" });
      return res.end(`<ListBucketResult>${items.map(([k, o]) => `<Contents><Key>${k}</Key><Size>${o.body.length}</Size><LastModified>2026-10-24T03:00:00Z</LastModified></Contents>`).join("")}<IsTruncated>false</IsTruncated></ListBucketResult>`);
    }
    const o = objects.get(key);
    if (req.method === "DELETE") {
      objects.delete(key);
      return res.writeHead(204).end();
    }
    if (!o) return res.writeHead(404).end("NoSuchKey");
    if (req.method === "HEAD") return res.writeHead(200, { "content-length": o.body.length }).end();
    const m = /bytes=(\d+)-(\d+)/.exec(String(req.headers.range ?? ""));
    if (m) {
      const [a, b] = [Number(m[1]), Number(m[2])];
      res.writeHead(206, { "content-range": `bytes ${a}-${b}/${o.body.length}`, "content-length": b - a + 1 });
      return res.end(o.body.subarray(a, b + 1));
    }
    res.writeHead(200, { "content-length": o.body.length, "content-type": o.type });
    res.end(o.body);
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  endpoint = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(() => server.close());

const cfg = () => r2Config({ R2_ENDPOINT: endpoint, R2_ACCESS_KEY_ID: "test-key", R2_SECRET_ACCESS_KEY: "test-secret", R2_BUCKET: "bucket" })!;

test("R2 is used only when every variable is set", () => {
  expect(r2Config({})).toBeNull();
  expect(r2Config({ R2_ACCOUNT_ID: "a", R2_ACCESS_KEY_ID: "k", R2_BUCKET: "b" })).toBeNull();
  expect(r2Config({ R2_ACCOUNT_ID: "a", R2_ACCESS_KEY_ID: "k", R2_SECRET_ACCESS_KEY: "s", R2_BUCKET: "b" })).toMatchObject({ bucket: "b" });
});

test("files go to the bucket signed, read back in byte ranges, and can be removed", async () => {
  const store = r2Storage(cfg());
  const data = Buffer.from("0123456789".repeat(100));
  const { key, size } = await store.put(Readable.from([data]), { ext: ".mp4", maxBytes: 5000, contentType: "video/mp4" });
  expect(size).toBe(1000);
  expect(objects.get(key)).toMatchObject({ type: "video/mp4" });
  expect(seen.at(-1)).toMatchObject({ method: "PUT", auth: true, sha: "UNSIGNED-PAYLOAD" });

  expect(await store.size(key)).toBe(1000);
  const part = await store.open(key, { start: 10, end: 19 });
  const chunks: Buffer[] = [];
  for await (const c of part.stream) chunks.push(c as Buffer);
  expect(Buffer.concat(chunks).toString()).toBe("0123456789");
  expect(part.size).toBe(1000);

  const url = new URL((await store.signedUrl(key, { seconds: 600, contentType: "video/mp4" }))!);
  expect(url.searchParams.get("X-Amz-Expires")).toBe("600");
  expect(url.searchParams.get("X-Amz-Signature")).toMatch(/^[0-9a-f]{64}$/);
  expect(url.searchParams.get("response-content-type")).toBe("video/mp4");
  expect(url.searchParams.get("X-Amz-Credential")).toContain("test-key");
  expect(url.toString()).not.toContain("test-secret");

  await expect(store.put(Readable.from([data]), { ext: ".mp4", maxBytes: 100 })).rejects.toThrow(/too large/i);
  await expect(store.open("../secret")).rejects.toThrow();
  await store.remove(key);
  expect(objects.has(key)).toBe(false);
});

test("backups can be listed by folder", async () => {
  const bucket = r2Bucket(cfg());
  objects.set("backups/daily/peak-2026-10-23.db.gz", { body: Buffer.from("x"), type: "application/gzip" });
  objects.set("other.txt", { body: Buffer.from("y"), type: "text/plain" });
  const list = await bucket.list("backups/");
  expect(list.map((x) => x.key)).toEqual(["backups/daily/peak-2026-10-23.db.gz"]);
});

test("production warns when data would be lost on the next deploy", () => {
  const r2 = { R2_ACCOUNT_ID: "a", R2_ACCESS_KEY_ID: "k", R2_SECRET_ACCESS_KEY: "s", R2_BUCKET: "b" };
  expect(storageStatus({ NODE_ENV: "development" }).problems).toEqual([]);
  expect(storageStatus({ NODE_ENV: "production" }).problems).toEqual(["database", "files"]);
  expect(storageStatus({ NODE_ENV: "production", RAILWAY_VOLUME_MOUNT_PATH: "/data", PEAK_DB_URL: "file:/data/peak.db", ...r2 })).toEqual({ database: "volume", files: "r2", problems: [] });
  expect(storageStatus({ NODE_ENV: "production", RAILWAY_VOLUME_MOUNT_PATH: "/data", PEAK_DB_URL: "file:./data/peak.db", ...r2 }).problems).toEqual(["database"]);
  expect(storageStatus({ NODE_ENV: "production", PEAK_DB_URL: "libsql://peak.turso.io", ...r2 }).database).toBe("hosted");
});
