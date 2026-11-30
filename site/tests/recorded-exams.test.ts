// @vitest-environment node
import { test, expect, vi } from "vitest";
import { createCipheriv } from "node:crypto";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Exam } from "@/lib/exam";

const KEY = "11".repeat(32);
const exam: Exam = { passMark: 70, maxAttempts: 3, questions: [{ id: "q1", type: "truefalse", points: 1, text: { ar: "س", en: "Q" }, options: [{ id: "true", text: { ar: "صح", en: "True" } }, { id: "false", text: { ar: "خطأ", en: "False" } }], correct: ["true"] }] };

function encrypt(value: unknown) {
  const iv = Buffer.alloc(12, 7);
  const c = createCipheriv("aes-256-gcm", Buffer.from(KEY, "hex"), iv);
  const data = Buffer.concat([c.update(JSON.stringify(value), "utf8"), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), data]).toString("base64");
}

vi.mock("@/content/recorded-exams.enc", () => ({ RECORDED_EXAMS: encrypt({ "advanced-program-design": exam, "science-behind-strength": exam }) }));

process.env.PEAK_DB_URL = "file:" + join(mkdtempSync(join(tmpdir(), "peak-exams-")), "test.db").replace(/\\/g, "/");
vi.stubEnv("EXAMS_KEY", "");
const errors = vi.spyOn(console, "error").mockImplementation(() => {});

const { ensureBooted } = await import("@/lib/boot");
const { seedRecordedCourses } = await import("@/lib/seed");
const repo = await import("@/lib/repo");
const { decryptExams } = await import("@/lib/recorded-exams");

test("the right key opens the exams; a missing, malformed or wrong key does not", () => {
  const payload = encrypt({ a: exam });
  expect(decryptExams(payload, KEY)?.a.questions[0].correct).toEqual(["true"]);
  expect(decryptExams(payload, undefined)).toBeNull();
  expect(decryptExams(payload, "short")).toBeNull();
  expect(decryptExams(payload, "22".repeat(32))).toBeNull();
  expect(decryptExams(payload.slice(0, -8) + "AAAAAAAA", KEY)).toBeNull();
});

test("without the key the site still starts, and the exams are added once the key is set", async () => {
  await ensureBooted();
  const course = (await repo.getCourseBySlug("science-behind-strength"))!;
  expect(await repo.getCurriculum(course.id!)).toEqual(expect.not.arrayContaining([expect.objectContaining({ lessons: expect.anything(), title: { ar: "الاختبار النهائي", en: "Final exam" } })]));
  expect(errors).toHaveBeenCalledWith(expect.stringContaining("EXAMS_KEY"));

  vi.stubEnv("EXAMS_KEY", KEY);
  await seedRecordedCourses();
  const tree = await repo.getCurriculum(course.id!);
  const final = tree.at(-1)!;
  expect(final.title.en).toBe("Final exam");
  expect(final.lessons[0].type).toBe("exam");
  expect(final.lessons[0].exam?.questions[0].correct).toEqual(["true"]);
  // running again adds nothing
  await seedRecordedCourses();
  expect((await repo.getCurriculum(course.id!)).length).toBe(tree.length);
});
