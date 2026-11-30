// @vitest-environment node
import { test, expect } from "vitest";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.PEAK_DB_URL = "file:" + join(mkdtempSync(join(tmpdir(), "peak-reset-")), "test.db").replace(/\\/g, "/");
const repo = await import("@/lib/repo");
const reset = await import("@/lib/password-reset");
const { hashPassword, verifyPassword } = await import("@/lib/auth-core");
const { db } = await import("@/lib/db");

const user = await repo.createUser({ email: "reset@example.com", name: "Rana Reset", passwordHash: await hashPassword("old-password-1"), role: "student" });

test("a reset link works once, changes the password and signs out every device", async () => {
  const token = (await reset.createResetToken(user.id))!;
  expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
  // only a hash of the code is stored
  const stored = (await (await db()).execute("SELECT token_hash FROM password_resets")).rows.map((r) => String(r.token_hash));
  expect(stored).not.toContain(token);
  expect(await reset.checkResetToken(token)).toBe(user.id);

  const before = (await repo.getUserById(user.id))!.sessionVersion;
  expect(await reset.resetPassword(token, "new-password-1")).toBe(user.id);
  const after = (await repo.getUserById(user.id))!;
  expect(after.sessionVersion).toBe(before + 1);
  expect(await verifyPassword("new-password-1", after.passwordHash)).toBe(true);

  expect(await reset.resetPassword(token, "another-pass-1")).toBeNull(); // used up
  expect(await reset.checkResetToken("not-a-real-token")).toBeNull();
});

test("links expire after an hour and older links stop working once one is used", async () => {
  const now = new Date("2026-10-24T10:00:00Z");
  const a = (await reset.createResetToken(user.id, now))!;
  const b = (await reset.createResetToken(user.id, now))!;
  expect(await reset.checkResetToken(a, new Date("2026-10-24T11:01:00Z"))).toBeNull();
  expect(await reset.resetPassword(b, "fresh-password-1", new Date("2026-10-24T10:30:00Z"))).toBe(user.id);
  expect(await reset.checkResetToken(a, new Date("2026-10-24T10:31:00Z"))).toBeNull();
});

test("no more than three links an hour per account", async () => {
  const now = new Date("2026-10-25T09:00:00Z");
  const other = await repo.createUser({ email: "busy@example.com", name: "Busy", passwordHash: await hashPassword("password-123"), role: "student" });
  for (let i = 0; i < 3; i++) expect(await reset.createResetToken(other.id, now)).not.toBeNull();
  expect(await reset.createResetToken(other.id, now)).toBeNull();
  expect(await reset.createResetToken(other.id, new Date("2026-10-25T10:01:00Z"))).not.toBeNull();
});

test("the email holds the link in both languages and nothing else about the account", () => {
  process.env.NEXT_PUBLIC_SITE_URL = "https://peak.example";
  const m = reset.resetMail("reset@example.com", "Rana Reset", "abc");
  expect(m.text).toContain("https://peak.example/ar/account/reset?token=abc");
  expect(m.text).toContain("https://peak.example/en/account/reset?token=abc");
  expect(m.text).not.toContain("reset@example.com");
});
