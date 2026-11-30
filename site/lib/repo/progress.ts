import { parseExam } from "../exam";
import { one, run, str } from "./shared";

export async function isEnrolled(userId: number, courseId: number): Promise<boolean> {
  return Boolean(await one("SELECT 1 FROM enrollments WHERE user_id = ? AND course_id = ?", [userId, courseId]));
}

export async function grantAccess(userId: number, courseId: number, grantedBy: number | null) {
  await run("INSERT OR IGNORE INTO enrollments (user_id, course_id, granted_by) VALUES (?, ?, ?)", [userId, courseId, grantedBy]);
}

export async function revokeAccess(userId: number, courseId: number) {
  await run("DELETE FROM enrollments WHERE user_id = ? AND course_id = ?", [userId, courseId]);
}

export async function listEnrollments(): Promise<{ userId: number; courseId: number }[]> {
  return (await run("SELECT user_id, course_id FROM enrollments")).rows.map((r) => ({ userId: Number(r.user_id), courseId: Number(r.course_id) }));
}

export async function listEnrolledCourseIds(userId: number): Promise<number[]> {
  return (await run("SELECT course_id FROM enrollments WHERE user_id = ?", [userId])).rows.map((r) => Number(r.course_id));
}

export async function setLessonDone(userId: number, lessonId: number, done: boolean) {
  if (done) await run("INSERT OR IGNORE INTO progress (user_id, lesson_id) VALUES (?, ?)", [userId, lessonId]);
  else await run("DELETE FROM progress WHERE user_id = ? AND lesson_id = ?", [userId, lessonId]);
}

export async function completedLessonIds(userId: number, courseId: number): Promise<number[]> {
  return (
    await run(
      "SELECT p.lesson_id FROM progress p JOIN lessons l ON l.id = p.lesson_id JOIN modules m ON m.id = l.module_id WHERE p.user_id = ? AND m.course_id = ?",
      [userId, courseId],
    )
  ).rows.map((r) => Number(r.lesson_id));
}

/** Progress over the required lessons only; optional extras never hold back the course or its certificate. */
export async function courseProgress(userId: number, courseId: number): Promise<{ done: number; total: number; percent: number; completedAt?: string }> {
  const r = await one(
    `SELECT COUNT(*) AS total, COUNT(p.lesson_id) AS done, MAX(p.completed_at) AS last
     FROM lessons l JOIN modules m ON m.id = l.module_id
     LEFT JOIN progress p ON p.lesson_id = l.id AND p.user_id = ?
     WHERE m.course_id = ? AND l.required = 1`,
    [userId, courseId],
  );
  const total = Number(r?.total ?? 0);
  const done = Number(r?.done ?? 0);
  return { done, total, percent: total === 0 ? 0 : Math.round((done / total) * 100), completedAt: total > 0 && done >= total ? str(r?.last) : undefined };
}

/** Courses where the person has used every attempt at an exam without passing (and nothing waits for review). */
export async function failedExamCourseIds(userId: number): Promise<number[]> {
  const rows = (
    await run(
      `SELECT m.course_id, l.exam_json, COUNT(*) AS tries, SUM(a.passed) AS passes, SUM(a.status = 'review') AS reviews
       FROM exam_attempts a JOIN lessons l ON l.id = a.lesson_id JOIN modules m ON m.id = l.module_id
       WHERE a.user_id = ? GROUP BY l.id`,
      [userId],
    )
  ).rows;
  const failed = rows.filter((r) => {
    const max = r.exam_json ? parseExam(String(r.exam_json))?.maxAttempts : null;
    return Number(r.passes ?? 0) === 0 && Number(r.reviews ?? 0) === 0 && max !== null && max !== undefined && Number(r.tries) >= max;
  });
  return [...new Set(failed.map((r) => Number(r.course_id)))];
}

/** Where the person stopped in each video of a course, in seconds. */
export async function watchPositions(userId: number, courseId: number): Promise<Record<number, number>> {
  const rows = (
    await run(
      "SELECT w.lesson_id, w.position_sec FROM lesson_watch w JOIN lessons l ON l.id = w.lesson_id JOIN modules m ON m.id = l.module_id WHERE w.user_id = ? AND m.course_id = ?",
      [userId, courseId],
    )
  ).rows;
  return Object.fromEntries(rows.map((r) => [Number(r.lesson_id), Number(r.position_sec)]));
}

export async function saveWatchPosition(userId: number, lessonId: number, seconds: number) {
  await run(
    `INSERT INTO lesson_watch (user_id, lesson_id, position_sec, updated_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)
     ON CONFLICT (user_id, lesson_id) DO UPDATE SET position_sec = excluded.position_sec, updated_at = excluded.updated_at`,
    [userId, lessonId, Math.max(0, Math.round(seconds * 10) / 10)],
  );
}

/**
 * The lesson to open when someone continues a course: the one they touched last if it is unfinished,
 * otherwise the next unfinished lesson after it, otherwise the first unfinished one.
 */
export async function resumeLessonId(userId: number, courseId: number, ordered: number[], doneIds: number[]): Promise<number | undefined> {
  if (ordered.length === 0) return undefined;
  const last = await one(
    `SELECT x.lesson_id FROM (
       SELECT w.lesson_id, w.updated_at AS at FROM lesson_watch w WHERE w.user_id = ?
       UNION ALL SELECT p.lesson_id, p.completed_at AS at FROM progress p WHERE p.user_id = ?
     ) x JOIN lessons l ON l.id = x.lesson_id JOIN modules m ON m.id = l.module_id
     WHERE m.course_id = ? ORDER BY x.at DESC, x.lesson_id DESC LIMIT 1`,
    [userId, userId, courseId],
  );
  const done = new Set(doneIds);
  const start = last ? ordered.indexOf(Number(last.lesson_id)) : -1;
  if (start >= 0) {
    const after = ordered.slice(start).find((id) => !done.has(id));
    if (after !== undefined) return after;
  }
  return ordered.find((id) => !done.has(id)) ?? ordered[0];
}
