// @vitest-environment node
import { test, expect, beforeAll } from "vitest";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.PEAK_DB_URL = "file:" + join(mkdtempSync(join(tmpdir(), "peak-cert-")), "test.db").replace(/\\/g, "/");
const repo = await import("@/lib/repo");

const examJson = JSON.stringify({
  passMark: 50,
  maxAttempts: 2,
  questions: [
    { id: "q1", text: { en: "2+2?", ar: "" }, options: [{ id: "a", text: { en: "4", ar: "" } }, { id: "b", text: { en: "5", ar: "" } }], correct: "a" },
  ],
});

let userId = 0;
let courseId = 0;
let articleId = 0;
let examId = 0;

beforeAll(async () => {
  userId = (await repo.createUser({ email: "c@example.com", name: "Cert Student", passwordHash: "x", role: "student" })).id;
  const c = await repo.createCourse({ slug: "cert-course", titleEn: "Cert Course", titleAr: "كورس الشهادة", certificate: true, free: true });
  courseId = c.id;
  await repo.setPublished(courseId, true);
  const m = await repo.addModule(courseId, { titleEn: "M", titleAr: "م" });
  articleId = (await repo.addLesson(m.id, { type: "article", titleEn: "Read", titleAr: "اقرأ", bodyEn: "x" })).id;
  examId = (await repo.addLesson(m.id, { type: "exam", titleEn: "Final exam", titleAr: "الاختبار النهائي", examJson })).id;
});

test("exam lessons keep their questions and expose them through getLesson", async () => {
  const l = await repo.getLesson(examId);
  expect(l?.type).toBe("exam");
  expect(l?.exam?.questions).toHaveLength(1);
  expect(l?.exam?.maxAttempts).toBe(2);
});

test("attempts are recorded newest first and counted", async () => {
  await repo.recordAttempt(userId, examId, { score: 0, total: 1, percent: 0, passed: false, needsReview: false, results: [] }, { q1: "b" });
  await repo.recordAttempt(userId, examId, { score: 1, total: 1, percent: 100, passed: true, needsReview: false, results: [] }, { q1: "a" });
  const list = await repo.listAttempts(userId, examId);
  expect(list.map((a) => a.percent)).toEqual([100, 0]);
  expect(list[0].passed).toBe(true);
});

test("no certificate until every lesson is complete, then exactly one with a verification code", async () => {
  await repo.setLessonDone(userId, articleId, true);
  expect(await repo.ensureCertificate(userId, courseId)).toBeUndefined();
  await repo.setLessonDone(userId, examId, true);
  const cert = await repo.ensureCertificate(userId, courseId);
  expect(cert?.code).toMatch(/^PP-[A-Z0-9]{4}-[A-Z0-9]{4}$/);
  const again = await repo.ensureCertificate(userId, courseId);
  expect(again?.code).toBe(cert?.code);
  const found = await repo.getCertificateByCode(cert!.code);
  expect(found).toMatchObject({ studentName: "Cert Student", courseTitle: { en: "Cert Course", ar: "كورس الشهادة" } });
  expect((await repo.listCertificates(userId)).map((c) => c.code)).toEqual([cert!.code]);
});

test("courses without a certificate never issue one", async () => {
  const c = await repo.createCourse({ slug: "no-cert", titleEn: "No cert", titleAr: "بدون", certificate: false, free: true });
  const m = await repo.addModule(c.id, { titleEn: "M", titleAr: "م" });
  const l = await repo.addLesson(m.id, { type: "article", titleEn: "One", titleAr: "واحد" });
  await repo.setLessonDone(userId, l.id, true);
  expect(await repo.ensureCertificate(userId, c.id)).toBeUndefined();
});

test("unknown certificate codes are not found", async () => {
  expect(await repo.getCertificateByCode("PP-NOPE-NOPE")).toBeUndefined();
});
