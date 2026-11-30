// @vitest-environment node
import { test, expect, beforeAll } from "vitest";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.PEAK_DB_URL = "file:" + join(mkdtempSync(join(tmpdir(), "peak-req-")), "test.db").replace(/\\/g, "/");
const repo = await import("@/lib/repo");

let userId = 0;
let courseId = 0;

beforeAll(async () => {
  userId = (await repo.createUser({ email: "r@example.com", name: "R", passwordHash: "x", role: "student" })).id;
  courseId = (await repo.getCourseBySlug("performance-training-series"))!.id;
});

test("inquiries are stored locally, listed newest first and can be marked handled", async () => {
  const a = await repo.createInquiry({ name: "A", email: "a@example.com", branch: "academy", message: "first" });
  const b = await repo.createInquiry({ name: "B", email: "b@example.com", branch: "corporate", message: "second" });
  const list = await repo.listInquiries();
  expect(list.map((i) => i.id)).toEqual([b.id, a.id]);
  expect(list[0].handled).toBe(false);
  await repo.setInquiryHandled(a.id, true);
  expect((await repo.listInquiries()).find((i) => i.id === a.id)?.handled).toBe(true);
  expect(await repo.countOpenInquiries()).toBe(1);
});

test("a student can request a seat once; the request shows as pending", async () => {
  const r1 = await repo.requestSeat(userId, courseId, "Online please");
  const r2 = await repo.requestSeat(userId, courseId, "again");
  expect(r2.id).toBe(r1.id);
  expect((await repo.getSeatRequest(userId, courseId))?.status).toBe("pending");
  expect(await repo.countPendingRequests()).toBe(1);
});

test("approving a request grants access; declining does not", async () => {
  const req = (await repo.getSeatRequest(userId, courseId))!;
  await repo.decideSeatRequest(req.id, "approved", 1);
  expect(await repo.isEnrolled(userId, courseId)).toBe(true);
  expect((await repo.getSeatRequest(userId, courseId))?.status).toBe("approved");
  expect(await repo.countPendingRequests()).toBe(0);

  const other = (await repo.getCourseBySlug("advanced-program-design"))!.id;
  const r = await repo.requestSeat(userId, other, "");
  await repo.decideSeatRequest(r.id, "declined", 1);
  expect(await repo.isEnrolled(userId, other)).toBe(false);
  const listed = await repo.listSeatRequests();
  expect(listed.find((x) => x.id === r.id)).toMatchObject({ status: "declined", userEmail: "r@example.com" });
});

test("a declined student can ask again, which reopens the request", async () => {
  const other = (await repo.getCourseBySlug("advanced-program-design"))!.id;
  await repo.requestSeat(userId, other, "second try");
  expect((await repo.getSeatRequest(userId, other))?.status).toBe("pending");
});
