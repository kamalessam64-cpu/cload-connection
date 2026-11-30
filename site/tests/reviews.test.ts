// @vitest-environment node
import { test, expect, beforeAll } from "vitest";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.PEAK_DB_URL = "file:" + join(mkdtempSync(join(tmpdir(), "peak-rev-")), "test.db").replace(/\\/g, "/");
const repo = await import("@/lib/repo");
const { gradeExam } = await import("@/lib/exam");

const examJson = JSON.stringify({
  passMark: 60,
  questions: [
    { id: "q1", type: "truefalse", text: { en: "Deloads are planned", ar: "" }, correct: ["true"], points: 1 },
    { id: "q2", type: "essay", text: { en: "Explain supercompensation", ar: "" }, points: 3, guidance: { en: "Timing", ar: "" } },
  ],
});

let userId = 0;
let courseId = 0;
let examId = 0;

beforeAll(async () => {
  userId = (await repo.createUser({ email: "rev@example.com", name: "Review Student", passwordHash: "x", role: "student" })).id;
  const c = await repo.createCourse({ slug: "rev-course", titleEn: "Review Course", titleAr: "مراجعة", certificate: true, free: true });
  courseId = c.id;
  await repo.setPublished(courseId, true);
  const m = await repo.addModule(courseId, { titleEn: "M", titleAr: "م" });
  examId = (await repo.addLesson(m.id, { type: "exam", titleEn: "Essay exam", titleAr: "اختبار", examJson })).id;
});

test("an attempt with an essay is stored for review and shows up in the review queue", async () => {
  const lesson = (await repo.getLesson(examId))!;
  const answers = { q1: "true", q2: "Growth happens after recovery." };
  const result = gradeExam(lesson.exam!, answers);
  const attempt = await repo.recordAttempt(userId, examId, result, answers);
  expect(attempt.status).toBe("review");
  expect(await repo.countPendingReviews()).toBe(1);
  const queue = await repo.listPendingReviews();
  expect(queue[0]).toMatchObject({ id: attempt.id, studentName: "Review Student", lessonTitle: "Essay exam", courseTitle: "Review Course" });
  const full = await repo.getAttemptForReview(attempt.id);
  expect(full?.answers.q2).toBe("Growth happens after recovery.");
});

test("finishing the review grades the attempt, completes the lesson and issues the certificate", async () => {
  const [pending] = await repo.listPendingReviews();
  const done = await repo.finishReview(pending.id, { q2: 2 }, 1);
  expect(done).toMatchObject({ status: "graded", passed: true, percent: 75 });
  expect(await repo.countPendingReviews()).toBe(0);
  expect((await repo.completedLessonIds(userId, courseId)).includes(examId)).toBe(true);
  expect((await repo.listCertificates(userId)).map((c) => c.courseId)).toContain(courseId);
  // a second review of the same attempt changes nothing
  expect(await repo.finishReview(pending.id, { q2: 0 }, 1)).toBeUndefined();
});

test("a failed review leaves the lesson open for another attempt", async () => {
  const other = (await repo.createUser({ email: "rev2@example.com", name: "Second", passwordHash: "x", role: "student" })).id;
  const lesson = (await repo.getLesson(examId))!;
  const answers = { q1: "false", q2: "Not sure." };
  const attempt = await repo.recordAttempt(other, examId, gradeExam(lesson.exam!, answers), answers);
  const done = await repo.finishReview(attempt.id, { q2: 0 }, 1);
  expect(done?.passed).toBe(false);
  expect((await repo.completedLessonIds(other, courseId)).includes(examId)).toBe(false);
});
