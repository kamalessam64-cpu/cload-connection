// @vitest-environment node
import { test, expect, vi, afterEach } from "vitest";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createClient } from "@libsql/client";
import { clientIp } from "@/lib/client-ip";
import { createLimiter, withPasswordSlot } from "@/lib/rate-limit";
import { readBody, readForm } from "@/lib/read-body";
import { safeLocale, safeNext } from "@/lib/safe-redirect";
import { copyDatabase } from "@/lib/backup";

afterEach(() => vi.unstubAllEnvs());

const rule = { max: 2, windowMs: 1000 };

test("a limiter stops at the limit and opens again when the window passes", () => {
  const l = createLimiter();
  expect(l.take([["a", rule]], 0)).toBe(true);
  expect(l.take([["a", rule]], 10)).toBe(true);
  expect(l.take([["a", rule]], 20)).toBe(false);
  expect(l.take([["b", rule]], 20)).toBe(true);
  expect(l.take([["a", rule]], 1500)).toBe(true);
});

test("when one limit is full, nothing is counted against the others", () => {
  const l = createLimiter();
  l.take([["full", { max: 1, windowMs: 1000 }]], 0);
  for (let i = 0; i < 5; i++) expect(l.take([["open", rule], ["full", { max: 1, windowMs: 1000 }]], 1)).toBe(false);
  expect(l.take([["open", rule]], 2)).toBe(true);
  expect(l.take([["open", rule]], 3)).toBe(true);
});

test("a released attempt does not count", () => {
  const l = createLimiter();
  const checks: [string, typeof rule][] = [["a", rule]];
  for (let i = 0; i < 10; i++) {
    expect(l.take(checks, i)).toBe(true);
    l.release(checks);
  }
});

test("the limiter cannot be made to remember unlimited addresses", () => {
  const l = createLimiter(100);
  for (let i = 0; i < 5000; i++) l.take([[`ip-${i}`, rule]], i);
  expect(l.size()).toBeLessThanOrEqual(100);
});

test("only a few password checks run at once, and a flood is turned away", async () => {
  let running = 0;
  let most = 0;
  const release: (() => void)[] = [];
  const job = () =>
    withPasswordSlot(async () => {
      running++;
      most = Math.max(most, running);
      await new Promise<void>((r) => release.push(r));
      running--;
      return "done";
    });
  const all = Array.from({ length: 40 }, job);
  await new Promise((r) => setTimeout(r, 5));
  while (release.length) {
    release.shift()!();
    await new Promise((r) => setTimeout(r, 1));
  }
  const results = await Promise.all(all);
  expect(most).toBe(2);
  expect(results.filter((x) => x === null).length).toBe(22);
  expect(results.filter((x) => x === "done").length).toBe(18);
});

test("a made-up forwarded address is ignored", () => {
  const h = (o: Record<string, string>) => new Headers(o);
  // on Render: only the header Cloudflare writes counts
  const render = { CLIENT_IP_HEADER: "cf-connecting-ip" };
  expect(clientIp(h({ "cf-connecting-ip": "81.97.145.24", "x-forwarded-for": "1.2.3.4, 81.97.145.24, 10.0.0.1" }), render)).toBe("81.97.145.24");
  expect(clientIp(h({ "x-forwarded-for": "1.2.3.4" }), render)).toBe("unknown");
  // elsewhere: the entry the nearest proxy added, never the visitor's own first entry
  expect(clientIp(h({ "x-forwarded-for": "1.2.3.4, 9.9.9.9" }), {})).toBe("9.9.9.9");
  expect(clientIp(h({}), {})).toBe("unknown");
});

test("after signing in, only pages on this site can be opened", () => {
  const home = "/en/account";
  for (const bad of ["//evil.example/x", "/\\evil.example/x", "/\t/evil.example/x", "/\n/evil.example", "\\\\evil.example", "https://evil.example/x", "javascript:alert(1)", "", null, 5]) expect(safeNext(bad, home)).toBe(home);
  expect(safeNext("/en/learn/x?lesson=3#top", home)).toBe("/en/learn/x?lesson=3#top");
  expect(safeNext("/ar/coaching/join/abc", home)).toBe("/ar/coaching/join/abc");
  expect(safeLocale("/evil.example")).toBe("en");
  expect(safeLocale("ar")).toBe("ar");
});

function chunked(parts: number, size: number, headers: Record<string, string> = {}) {
  let sent = 0;
  const body = new ReadableStream<Uint8Array>({
    pull(c) {
      if (sent++ >= parts) return c.close();
      c.enqueue(new Uint8Array(size));
    },
  });
  return { req: new Request("http://x/", { method: "POST", body, headers, duplex: "half" } as RequestInit), sentCount: () => sent };
}

test("an oversized body is refused while it arrives, even with no size header", async () => {
  const { req, sentCount } = chunked(1000, 1024);
  expect(await readBody(req, 4096)).toBeNull();
  expect(sentCount()).toBeLessThan(20);
});

test("a declared oversized body is refused without reading it, and a normal one comes through whole", async () => {
  const big = new Request("http://x/", { method: "POST", body: "x".repeat(10), headers: { "content-length": "99999" } });
  expect(await readBody(big, 100)).toBeNull();
  const ok = new Request("http://x/", { method: "POST", body: "hello" });
  expect(new TextDecoder().decode((await readBody(ok, 100))!)).toBe("hello");
  const form = new FormData();
  form.append("name", "Sara");
  const parsed = await readForm(new Request("http://x/", { method: "POST", body: form }), 4096);
  expect(parsed?.get("name")).toBe("Sara");
  expect(await readForm(new Request("http://x/", { method: "POST", body: "not a form", headers: { "content-type": "multipart/form-data; boundary=z" } }), 4096)).toBeNull();
});

test("a hosted database is copied whole into a restorable file", async () => {
  const dir = mkdtempSync(join(tmpdir(), "peak-copy-")).replace(/\\/g, "/");
  const source = createClient({ url: `file:${dir}/source.db` });
  await source.batch(
    [
      "CREATE TABLE people (id INTEGER PRIMARY KEY, name TEXT NOT NULL, photo BLOB, score REAL)",
      'CREATE TABLE "odd ""name" (a TEXT, b INTEGER)',
      "CREATE INDEX idx_people_name ON people(name)",
      "INSERT INTO people (id, name, photo, score) VALUES (7, 'سارة', x'00ff10', 1.5), (900, 'O''Neil', NULL, NULL)",
      'INSERT INTO "odd ""name" VALUES (\'x\', 1)',
    ],
    "write",
  );
  for (let i = 1000; i < 2300; i += 100) await source.batch(Array.from({ length: 100 }, (_, n) => ({ sql: "INSERT INTO people (id, name) VALUES (?, ?)", args: [i + n, `p${i + n}`] })), "write");

  await copyDatabase(source, `${dir}/copy.db`);
  const copy = createClient({ url: `file:${dir}/copy.db` });
  expect(Number((await copy.execute("SELECT COUNT(*) n FROM people")).rows[0].n)).toBe(1302);
  const row = (await copy.execute("SELECT name, photo, score FROM people WHERE id = 7")).rows[0];
  expect(row.name).toBe("سارة");
  expect([...new Uint8Array(row.photo as ArrayBuffer)]).toEqual([0, 255, 16]);
  expect(row.score).toBe(1.5);
  expect((await copy.execute("SELECT name FROM people WHERE id = 900")).rows[0].name).toBe("O'Neil");
  expect(Number((await copy.execute('SELECT COUNT(*) n FROM "odd ""name"')).rows[0].n)).toBe(1);
  expect((await copy.execute("SELECT name FROM sqlite_master WHERE type = 'index' AND name = 'idx_people_name'")).rows).toHaveLength(1);
  copy.close();
  source.close();
});

test("a database failure at start-up is retried instead of sticking until a restart", async () => {
  vi.resetModules();
  let healthy = false;
  let attempts = 0;
  vi.doMock("@libsql/client", () => ({
    createClient: () => ({
      batch: async () => {
        attempts++;
        if (!healthy) throw new Error("database unreachable");
        return [];
      },
      execute: async () => ({ rows: [] }),
      close: () => {},
    }),
  }));
  delete (globalThis as unknown as { __peakDb?: unknown }).__peakDb;
  vi.stubEnv("PEAK_DB_URL", "http://127.0.0.1:1");
  const { db } = await import("@/lib/db");
  await expect(db()).rejects.toThrow("unreachable");
  healthy = true;
  await expect(db()).resolves.toBeTruthy();
  expect(attempts).toBe(2);
  vi.doUnmock("@libsql/client");
  delete (globalThis as unknown as { __peakDb?: unknown }).__peakDb;
});
