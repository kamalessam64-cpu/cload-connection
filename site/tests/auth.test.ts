// @vitest-environment node
import { test, expect } from "vitest";

process.env.AUTH_SECRET = "test-secret-test-secret-test-secret-123456";
const { hashPassword, verifyPassword, signSession, verifySession, validatePassword } = await import("@/lib/auth-core");

test("password hashing round-trips and rejects a wrong password", async () => {
  const h = await hashPassword("correct horse battery");
  expect(h).not.toContain("correct horse");
  expect(await verifyPassword("correct horse battery", h)).toBe(true);
  expect(await verifyPassword("wrong", h)).toBe(false);
});

test("two hashes of the same password differ (random salt)", async () => {
  expect(await hashPassword("same-password-1")).not.toBe(await hashPassword("same-password-1"));
});

test("malformed stored hashes never verify", async () => {
  expect(await verifyPassword("x", "")).toBe(false);
  expect(await verifyPassword("x", "garbage")).toBe(false);
});

test("session tokens verify, and tampered or expired ones are rejected", async () => {
  const t = await signSession(42, 60);
  expect(await verifySession(t)).toEqual({ uid: 42, v: 0 });
  expect(await verifySession(t.slice(0, -2) + "xx")).toBeNull();
  expect(await verifySession("")).toBeNull();
  const expired = await signSession(7, -10);
  expect(await verifySession(expired)).toBeNull();
});

test("password rule: at least 8 characters", () => {
  expect(validatePassword("short")).toBe(false);
  expect(validatePassword("long-enough")).toBe(true);
});
