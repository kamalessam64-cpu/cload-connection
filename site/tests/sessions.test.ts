// @vitest-environment node
import { test, expect } from "vitest";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.PEAK_DB_URL = "file:" + join(mkdtempSync(join(tmpdir(), "peak-ses-")), "test.db").replace(/\\/g, "/");
const repo = await import("@/lib/repo");

test("an exam session allows a submit before its deadline, once", async () => {
  const s = await repo.startExamSession(1, 10, 60, 1_000_000);
  expect(s.deadline).toBe(1_000_000 + (60 + repo.EXAM_GRACE_SECONDS) * 1000);
  // starting again while it is open returns the same session (a page reload keeps the clock running)
  expect((await repo.startExamSession(1, 10, 60, 1_030_000)).id).toBe(s.id);
  expect(await repo.closeExamSession(1, 10, 1_050_000)).toBe("ok");
  expect(await repo.closeExamSession(1, 10, 1_050_001)).toBe("missing");
});

test("a submit after the deadline is refused", async () => {
  await repo.startExamSession(2, 10, 30, 0);
  expect(await repo.closeExamSession(2, 10, (30 + repo.EXAM_GRACE_SECONDS) * 1000 + 1)).toBe("expired");
});

test("a submit without starting the exam is refused", async () => {
  expect(await repo.closeExamSession(3, 10, 5)).toBe("missing");
});
