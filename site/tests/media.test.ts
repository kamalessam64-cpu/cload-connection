// @vitest-environment node
import { test, expect } from "vitest";
import { mkdtempSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Readable } from "node:stream";

process.env.UPLOAD_DIR = mkdtempSync(join(tmpdir(), "peak-up-"));

const { parseRange } = await import("@/lib/http-range");
const { canAccessLesson } = await import("@/lib/access");
const { localStorage } = await import("@/lib/storage");

test("parseRange handles open, closed, suffix and invalid ranges", () => {
  expect(parseRange("bytes=0-99", 1000)).toEqual({ start: 0, end: 99 });
  expect(parseRange("bytes=500-", 1000)).toEqual({ start: 500, end: 999 });
  expect(parseRange("bytes=-100", 1000)).toEqual({ start: 900, end: 999 });
  expect(parseRange("bytes=0-5000", 1000)).toEqual({ start: 0, end: 999 });
  expect(parseRange("bytes=2000-", 1000)).toBe("unsatisfiable");
  expect(parseRange("bytes=9-3", 1000)).toBe("unsatisfiable");
  expect(parseRange(null, 1000)).toBeNull();
  expect(parseRange("items=1-2", 1000)).toBeNull();
});

const course = (free: boolean) => ({ id: 1, free });
const lesson = (freePreview: boolean) => ({ freePreview });

test("access: admin always; preview lessons for anyone; free courses need sign-in; paid need enrollment", () => {
  const admin = { id: 1, role: "admin" as const };
  const student = { id: 2, role: "student" as const };
  expect(canAccessLesson({ user: admin, course: course(false), lesson: lesson(false), enrolled: false })).toBe(true);
  expect(canAccessLesson({ user: null, course: course(false), lesson: lesson(true), enrolled: false })).toBe(true);
  expect(canAccessLesson({ user: null, course: course(true), lesson: lesson(false), enrolled: false })).toBe(false);
  expect(canAccessLesson({ user: student, course: course(true), lesson: lesson(false), enrolled: false })).toBe(true);
  expect(canAccessLesson({ user: student, course: course(false), lesson: lesson(false), enrolled: false })).toBe(false);
  expect(canAccessLesson({ user: student, course: course(false), lesson: lesson(false), enrolled: true })).toBe(true);
});

test("storage writes a stream, reads byte ranges, enforces the size cap and blocks path traversal", async () => {
  const data = Buffer.from("0123456789".repeat(10));
  const { key, size } = await localStorage.put(Readable.from([data]), { ext: ".mp4", maxBytes: 1000 });
  expect(size).toBe(100);
  expect(key).toMatch(/^[a-f0-9-]+\.mp4$/);
  const part = await localStorage.open(key, { start: 10, end: 19 });
  const chunks: Buffer[] = [];
  for await (const c of part.stream) chunks.push(c as Buffer);
  expect(Buffer.concat(chunks).toString()).toBe("0123456789");

  await expect(localStorage.put(Readable.from([data]), { ext: ".mp4", maxBytes: 50 })).rejects.toThrow(/too large/i);
  await expect(localStorage.open("../secret.txt")).rejects.toThrow();
  await localStorage.remove(key);
  expect(existsSync(join(process.env.UPLOAD_DIR!, key))).toBe(false);
  expect(readFileSync).toBeTruthy();
});
