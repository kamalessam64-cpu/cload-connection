import type { Row } from "@libsql/client";
import { gradeExam, type Answers, type ExamResult, type QuestionResult } from "../exam";
import { ensureCertificate } from "./certificates";
import { getLesson } from "./curriculum";
import { setLessonDone } from "./progress";
import { one, run } from "./shared";

export type Attempt = {
  id: number;
  percent: number;
  score: number;
  total: number;
  passed: boolean;
  /** graded: final. review: has essays waiting for the admin. */
  status: "graded" | "review";
  results: QuestionResult[];
  createdAt: string;
};

const toAttempt = (r: Row): Attempt => ({
  id: Number(r.id),
  percent: Number(r.percent),
  score: Number(r.score),
  total: Number(r.total),
  passed: Boolean(Number(r.passed)),
  status: r.status === "review" ? "review" : "graded",
  results: r.detail_json ? (JSON.parse(String(r.detail_json)) as QuestionResult[]) : [],
  createdAt: String(r.created_at),
});

export async function recordAttempt(userId: number, lessonId: number, result: ExamResult, answers: Answers): Promise<Attempt> {
  const res = await run(
    "INSERT INTO exam_attempts (user_id, lesson_id, score, total, percent, passed, answers_json, status, detail_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
    [
      userId, lessonId, result.score, result.total, result.percent, result.passed ? 1 : 0, JSON.stringify(answers),
      result.needsReview ? "review" : "graded", JSON.stringify(result.results),
    ],
  );
  return toAttempt((await one("SELECT * FROM exam_attempts WHERE id = ?", [Number(res.lastInsertRowid)]))!);
}

export async function listAttempts(userId: number, lessonId: number): Promise<Attempt[]> {
  return (await run("SELECT * FROM exam_attempts WHERE user_id = ? AND lesson_id = ? ORDER BY id DESC", [userId, lessonId])).rows.map(toAttempt);
}

export type ReviewItem = { id: number; studentName: string; studentEmail: string; lessonTitle: string; courseTitle: string; createdAt: string };

const REVIEW_SELECT = `SELECT a.*, u.name AS student_name, u.email AS student_email, l.title_en AS lesson_title, c.title_en AS course_title, c.id AS course_id
  FROM exam_attempts a JOIN users u ON u.id = a.user_id JOIN lessons l ON l.id = a.lesson_id
  JOIN modules m ON m.id = l.module_id JOIN courses c ON c.id = m.course_id`;

export async function countPendingReviews(): Promise<number> {
  return Number((await one("SELECT COUNT(*) AS n FROM exam_attempts WHERE status = 'review'"))?.n ?? 0);
}

export async function listPendingReviews(): Promise<ReviewItem[]> {
  return (await run(`${REVIEW_SELECT} WHERE a.status = 'review' ORDER BY a.id ASC`)).rows.map((r) => ({
    id: Number(r.id),
    studentName: String(r.student_name),
    studentEmail: String(r.student_email),
    lessonTitle: String(r.lesson_title),
    courseTitle: String(r.course_title),
    createdAt: String(r.created_at),
  }));
}

export async function getAttemptForReview(id: number) {
  const r = await one(`${REVIEW_SELECT} WHERE a.id = ?`, [id]);
  if (!r) return undefined;
  const lesson = await getLesson(Number(r.lesson_id));
  return {
    ...toAttempt(r),
    userId: Number(r.user_id),
    courseId: Number(r.course_id),
    studentName: String(r.student_name),
    studentEmail: String(r.student_email),
    courseTitle: String(r.course_title),
    lessonTitle: String(r.lesson_title),
    answers: JSON.parse(String(r.answers_json)) as Answers,
    exam: lesson?.exam,
  };
}

/**
 * The admin's points for the essay questions finish an attempt. A pass completes the lesson
 * and may issue the course certificate. Returns undefined when the attempt is not waiting for review.
 */
export async function finishReview(attemptId: number, manual: Record<string, number>, adminId: number): Promise<Attempt | undefined> {
  const a = await getAttemptForReview(attemptId);
  if (!a || a.status !== "review" || !a.exam) return undefined;
  const essayIds = a.exam.questions.filter((q) => q.type === "essay").map((q) => q.id);
  const points = Object.fromEntries(essayIds.map((id) => [id, Number(manual[id] ?? 0) || 0]));
  const result = gradeExam(a.exam, a.answers, points);
  await run(
    "UPDATE exam_attempts SET score = ?, total = ?, percent = ?, passed = ?, status = 'graded', detail_json = ?, manual_json = ?, reviewed_by = ? WHERE id = ? AND status = 'review'",
    [result.score, result.total, result.percent, result.passed ? 1 : 0, JSON.stringify(result.results), JSON.stringify(points), adminId, attemptId],
  );
  const lessonId = Number((await one("SELECT lesson_id FROM exam_attempts WHERE id = ?", [attemptId]))?.lesson_id);
  if (result.passed) {
    await setLessonDone(a.userId, lessonId, true);
    await ensureCertificate(a.userId, a.courseId);
  }
  return toAttempt((await one("SELECT * FROM exam_attempts WHERE id = ?", [attemptId]))!);
}

/** Extra seconds on top of the question limits, for page loads and slow connections. */
export const EXAM_GRACE_SECONDS = 20;

export type ExamSession = { id: number; startedAt: number; deadline: number };

/** Starts the exam clock, or returns the clock already running so a reload does not reset it. */
export async function startExamSession(userId: number, lessonId: number, totalSeconds: number, now = Date.now()): Promise<ExamSession> {
  const open = await one("SELECT * FROM exam_sessions WHERE user_id = ? AND lesson_id = ? AND used = 0 AND deadline >= ? ORDER BY id DESC LIMIT 1", [userId, lessonId, now]);
  if (open) return { id: Number(open.id), startedAt: Number(open.started_at), deadline: Number(open.deadline) };
  const deadline = now + (totalSeconds + EXAM_GRACE_SECONDS) * 1000;
  const res = await run("INSERT INTO exam_sessions (user_id, lesson_id, started_at, deadline) VALUES (?, ?, ?, ?)", [userId, lessonId, now, deadline]);
  return { id: Number(res.lastInsertRowid), startedAt: now, deadline };
}

/** Closes the newest open session. "expired" when the submit came after the deadline. */
export async function closeExamSession(userId: number, lessonId: number, now = Date.now()): Promise<"ok" | "expired" | "missing"> {
  const s = await one("SELECT * FROM exam_sessions WHERE user_id = ? AND lesson_id = ? AND used = 0 ORDER BY id DESC LIMIT 1", [userId, lessonId]);
  if (!s) return "missing";
  await run("UPDATE exam_sessions SET used = 1 WHERE id = ?", [Number(s.id)]);
  return now <= Number(s.deadline) ? "ok" : "expired";
}
