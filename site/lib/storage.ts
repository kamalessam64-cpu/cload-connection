import { createReadStream, createWriteStream, mkdirSync, statSync } from "node:fs";
import { rm } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { AwsClient } from "aws4fetch";

/**
 * File storage behind one small interface. Local disk in development (and when no bucket is set);
 * a private Cloudflare R2 bucket when the R2_* variables are set. R2 charges nothing for downloads,
 * which matters for video, and private files are handed out as short-lived signed links.
 */
export type Range = { start: number; end: number };
export type PutOptions = { ext?: string; maxBytes: number; contentType?: string };

export interface FileStore {
  readonly kind: "local" | "r2";
  put(source: Readable, opts: PutOptions): Promise<{ key: string; size: number }>;
  size(key: string): Promise<number>;
  open(key: string, range?: Range): Promise<{ stream: Readable; size: number }>;
  remove(key: string): Promise<void>;
  /** A link that works for a few minutes without the site, or null when files are on local disk. */
  signedUrl(key: string, opts?: { seconds?: number; contentType?: string; download?: string }): Promise<string | null>;
}

const KEY = /^[a-f0-9-]{36}(\.[a-z0-9]{1,8})?$/;
const cleanExt = (ext?: string) => (ext && /^\.[a-z0-9]{1,8}$/i.test(ext) ? ext.toLowerCase() : "");

/** Counts bytes while copying and stops the copy once the limit is passed. */
function limiter(maxBytes: number, onSize: (n: number) => void) {
  let size = 0;
  return new Transform({
    transform(chunk, _enc, cb) {
      size += chunk.length;
      onSize(size);
      if (size > maxBytes) cb(new Error("File is too large"));
      else cb(null, chunk);
    },
  });
}

// ---------- local disk ----------

function root(): string {
  const dir = resolve(/*turbopackIgnore: true*/ process.env.UPLOAD_DIR ?? "./data/uploads");
  mkdirSync(dir, { recursive: true });
  return dir;
}

function pathFor(key: string): string {
  if (!KEY.test(key)) throw new Error("Invalid storage key");
  return join(root(), key);
}

export const localStorage: FileStore = {
  kind: "local",
  async put(source, opts) {
    const key = `${randomUUID()}${cleanExt(opts.ext)}`;
    const path = pathFor(key);
    let size = 0;
    try {
      await pipeline(source, limiter(opts.maxBytes, (n) => (size = n)), createWriteStream(path));
    } catch (e) {
      await rm(path, { force: true });
      throw e;
    }
    return { key, size };
  },
  async size(key) {
    return statSync(pathFor(key)).size;
  },
  async open(key, range) {
    const path = pathFor(key);
    return { stream: createReadStream(path, range), size: statSync(path).size };
  },
  async remove(key) {
    await rm(pathFor(key), { force: true });
  },
  async signedUrl() {
    return null;
  },
};

// ---------- Cloudflare R2 (S3 API) ----------

export type R2Config = { accountId: string; accessKeyId: string; secretAccessKey: string; bucket: string; endpoint?: string; region?: string };

export function r2Config(env: Record<string, string | undefined> = process.env): R2Config | null {
  const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET, R2_ENDPOINT, R2_REGION } = env;
  if (!R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !R2_BUCKET || (!R2_ACCOUNT_ID && !R2_ENDPOINT)) return null;
  return { accountId: R2_ACCOUNT_ID ?? "", accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY, bucket: R2_BUCKET, endpoint: R2_ENDPOINT, region: R2_REGION };
}

/** An S3-compatible client for one bucket. Used for uploaded files (keys at the root) and backups (under backups/). */
export function r2Bucket(cfg: R2Config) {
  const aws = new AwsClient({ accessKeyId: cfg.accessKeyId, secretAccessKey: cfg.secretAccessKey, service: "s3", region: cfg.region || "auto" });
  const base = `${(cfg.endpoint ?? `https://${cfg.accountId}.r2.cloudflarestorage.com`).replace(/\/$/, "")}/${cfg.bucket}`;
  const url = (path: string) => `${base}/${path.split("/").map(encodeURIComponent).join("/")}`;
  const check = async (res: Response, what: string) => {
    if (!res.ok) throw new Error(`R2 ${what} failed: ${res.status} ${(await res.text().catch(() => "")).slice(0, 200)}`);
    return res;
  };

  return {
    /** Uploads a file from disk (streamed, never loaded whole into memory). */
    async putFile(path: string, file: string, contentType = "application/octet-stream") {
      const size = statSync(file).size;
      await check(
        await aws.fetch(url(path), {
          method: "PUT",
          body: Readable.toWeb(createReadStream(file)) as unknown as BodyInit,
          headers: { "content-length": String(size), "content-type": contentType, "x-amz-content-sha256": "UNSIGNED-PAYLOAD" },
          // Node needs this to send a streamed body
          duplex: "half",
        } as RequestInit),
        "upload",
      );
      return size;
    },
    async head(path: string): Promise<number> {
      const res = await check(await aws.fetch(url(path), { method: "HEAD" }), "lookup");
      return Number(res.headers.get("content-length") ?? 0);
    },
    async get(path: string, range?: Range): Promise<Response> {
      return check(await aws.fetch(url(path), { headers: range ? { range: `bytes=${range.start}-${range.end}` } : {} }), "download");
    },
    async remove(path: string) {
      const res = await aws.fetch(url(path), { method: "DELETE" });
      if (!res.ok && res.status !== 404) await check(res, "delete");
    },
    async list(prefix: string): Promise<{ key: string; size: number; modified: string }[]> {
      const out: { key: string; size: number; modified: string }[] = [];
      let token = "";
      do {
        const q = new URLSearchParams({ "list-type": "2", prefix, ...(token ? { "continuation-token": token } : {}) });
        const xml = await (await check(await aws.fetch(`${base}?${q}`), "list")).text();
        for (const m of xml.matchAll(/<Contents>([\s\S]*?)<\/Contents>/g)) {
          const tag = (t: string) => new RegExp(`<${t}>([^<]*)</${t}>`).exec(m[1])?.[1] ?? "";
          out.push({ key: tag("Key").replace(/&amp;/g, "&"), size: Number(tag("Size")), modified: tag("LastModified") });
        }
        token = /<IsTruncated>true<\/IsTruncated>/.test(xml) ? (/<NextContinuationToken>([^<]*)</.exec(xml)?.[1] ?? "") : "";
      } while (token);
      return out;
    },
    async signedUrl(path: string, seconds: number, extra: Record<string, string> = {}): Promise<string> {
      const u = new URL(url(path));
      u.searchParams.set("X-Amz-Expires", String(seconds));
      for (const [k, v] of Object.entries(extra)) u.searchParams.set(k, v);
      const signed = await aws.sign(u.toString(), { method: "GET", aws: { signQuery: true } });
      return signed.url;
    },
  };
}

export function r2Storage(cfg: R2Config): FileStore {
  const bucket = r2Bucket(cfg);
  return {
    kind: "r2",
    async put(source, opts) {
      const key = `${randomUUID()}${cleanExt(opts.ext)}`;
      // stream to a temporary file first: the size limit is enforced and R2 gets an exact length
      const tmp = join(tmpdir(), `peak-up-${key}`);
      let size = 0;
      try {
        await pipeline(source, limiter(opts.maxBytes, (n) => (size = n)), createWriteStream(tmp));
        await bucket.putFile(key, tmp, opts.contentType);
      } finally {
        await rm(tmp, { force: true });
      }
      return { key, size };
    },
    async size(key) {
      if (!KEY.test(key)) throw new Error("Invalid storage key");
      return bucket.head(key);
    },
    async open(key, range) {
      if (!KEY.test(key)) throw new Error("Invalid storage key");
      const res = await bucket.get(key, range);
      const total = Number(/\/(\d+)$/.exec(res.headers.get("content-range") ?? "")?.[1] ?? res.headers.get("content-length") ?? 0);
      return { stream: Readable.fromWeb(res.body as never), size: total };
    },
    async remove(key) {
      if (KEY.test(key)) await bucket.remove(key);
    },
    async signedUrl(key, opts = {}) {
      if (!KEY.test(key)) throw new Error("Invalid storage key");
      const extra: Record<string, string> = {};
      if (opts.contentType) extra["response-content-type"] = opts.contentType;
      if (opts.download) extra["response-content-disposition"] = `attachment; filename*=UTF-8''${encodeURIComponent(opts.download)}`;
      return bucket.signedUrl(key, opts.seconds ?? 300, extra);
    },
  };
}

let chosen: FileStore | undefined;

/** The store this server uses: R2 when its variables are set, otherwise the local disk. */
export function files(): FileStore {
  if (!chosen) {
    const cfg = r2Config();
    chosen = cfg ? r2Storage(cfg) : localStorage;
  }
  return chosen;
}
