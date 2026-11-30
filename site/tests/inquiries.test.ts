import { test, expect, vi } from "vitest";
import { submitInquiry, createDedupe, type InquiryRow } from "@/lib/inquiries";

const valid = { name: "Sara", email: "sara@example.com", branch: "coaching" as const, message: "I want a plan." };

function deps(overrides: Partial<Parameters<typeof submitInquiry>[1]> = {}) {
  return {
    insert: vi.fn(async (_r: InquiryRow) => {}),
    notify: vi.fn(async (_r: InquiryRow) => {}),
    seen: createDedupe(60_000, () => 0),
    ...overrides,
  };
}

test("valid input inserts once and notifies once", async () => {
  const d = deps();
  expect(await submitInquiry(valid, d)).toEqual({ ok: true });
  expect(d.insert).toHaveBeenCalledTimes(1);
  expect(d.notify).toHaveBeenCalledTimes(1);
});

test("empty name or bad email is invalid and stores nothing", async () => {
  const d = deps();
  expect(await submitInquiry({ ...valid, name: " " }, d)).toEqual({ ok: false, reason: "invalid" });
  expect(await submitInquiry({ ...valid, email: "nope" }, d)).toEqual({ ok: false, reason: "invalid" });
  expect(await submitInquiry({ ...valid, message: "" }, d)).toEqual({ ok: false, reason: "invalid" });
  expect(await submitInquiry({ ...valid, branch: "x" as never }, d)).toEqual({ ok: false, reason: "invalid" });
  expect(d.insert).not.toHaveBeenCalled();
});

test("filled honeypot is silently dropped", async () => {
  const d = deps();
  expect(await submitInquiry({ ...valid, website: "http://spam" }, d)).toEqual({ ok: true });
  expect(d.insert).not.toHaveBeenCalled();
  expect(d.notify).not.toHaveBeenCalled();
});

test("insert failure reports unavailable and does not notify", async () => {
  const d = deps({ insert: vi.fn(async () => { throw new Error("db down"); }) });
  expect(await submitInquiry(valid, d)).toEqual({ ok: false, reason: "unavailable" });
  expect(d.notify).not.toHaveBeenCalled();
});

test("duplicate within 60s is stored once but still reported ok", async () => {
  const d = deps();
  await submitInquiry(valid, d);
  expect(await submitInquiry(valid, d)).toEqual({ ok: true });
  expect(d.insert).toHaveBeenCalledTimes(1);
});

test("email provider failure does not lose the stored inquiry", async () => {
  const d = deps({ notify: vi.fn(async () => { throw new Error("mail down"); }) });
  expect(await submitInquiry(valid, d)).toEqual({ ok: true });
  expect(d.insert).toHaveBeenCalledTimes(1);
});
