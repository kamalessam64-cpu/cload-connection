"use server";

import { revalidatePath } from "next/cache";
import { canAccessLesson } from "@/lib/access";
import { getCurrentUser } from "@/lib/auth";
import { youtubeClip } from "@/lib/video";
import { examSeconds, gradeExam, revealFor, type Answers, type QuestionResult, type Reveal } from "@/lib/exam";
import { completedLessonIds, ensureCertificate, getCourseById, getLesson, isEnrolled, listAttempts, recordAttempt, saveWatchPosition, setLessonDone, startExamSession, closeExamSession } from "@/lib/repo";

async function openLesson(lessonId: number) {
  const user = await getCurrentUser();
  if (!user) return null;
  const lesson = await getLesson(lessonId);
  const course = lesson ? await getCourseById(lesson.courseId) : undefined;
  if (!lesson || !course) return null;
  const enrolled = await isEnrolled(user.id, course.id);
  if (!canAccessLesson({ user: { id: user.id, role: user.role }, course: { id: course.id, free: course.free }, lesson, enrolled })) return null;
  return { user, lesson, course };
}

function refresh(locale: string, slug: string) {
  revalidatePath(`/${locale}/learn/${slug}`);
  revalidatePath(`/${locale}/account`);
  revalidatePath(`/${locale}/courses/${slug}`);
}

/** Marks a lesson complete or not. Exams cannot be marked by hand; passing them completes them. */
export async function setDoneAction(lessonId: number, done: boolean, locale: string, slug: string): Promise<{ ok: boolean; certificate?: string }> {
  const ctx = await openLesson(lessonId);
  if (!ctx || ctx.lesson.type === "exam") return { ok: false };
  await setLessonDone(ctx.user.id, lessonId, done);
  const cert = done ? await ensureCertificate(ctx.user.id, ctx.course.id) : undefined;
  refresh(locale, slug);
  return { ok: true, certificate: cert?.code };
}

/** share of an uploaded video that counts as watched (the player uses the same number) */
const WATCHED_SHARE = 0.9;

/**
 * Remembers where the person stopped in a video, and completes the lesson once 90% of it has played.
 * YouTube and Vimeo lessons do not report their position here; those keep the manual button.
 */
export async function saveWatchAction(lessonId: number, seconds: number, duration: number, locale: string, slug: string): Promise<{ ok: boolean; done?: boolean; certificate?: string }> {
  const ctx = await openLesson(lessonId);
  if (!ctx || ctx.lesson.type !== "video" || !Number.isFinite(seconds) || seconds < 0) return { ok: false };
  const capped = Number.isFinite(duration) && duration > 0 ? Math.min(seconds, duration) : seconds;
  await saveWatchPosition(ctx.user.id, lessonId, capped);
  if (!(Number.isFinite(duration) && duration > 0 && capped / duration >= WATCHED_SHARE)) return { ok: true };
  const already = (await completedLessonIds(ctx.user.id, ctx.course.id)).includes(lessonId);
  if (already) return { ok: true, done: true };
  await setLessonDone(ctx.user.id, lessonId, true);
  const cert = await ensureCertificate(ctx.user.id, ctx.course.id);
  refresh(locale, slug);
  return { ok: true, done: true, certificate: cert?.code };
}

/** The YouTube id of a lesson, handed over only when someone allowed to open that lesson presses play. */
export async function lessonVideoAction(lessonId: number): Promise<{ videoId: string } | null> {
  const user = await getCurrentUser();
  const lesson = await getLesson(lessonId);
  const course = lesson ? await getCourseById(lesson.courseId) : undefined;
  if (!lesson || !course || (!course.published && user?.role !== "admin")) return null;
  const enrolled = user ? await isEnrolled(user.id, course.id) : false;
  if (!canAccessLesson({ user: user ? { id: user.id, role: user.role } : null, course: { id: course.id, free: course.free }, lesson, enrolled })) return null;
  const clip = youtubeClip(lesson.videoUrl);
  return clip ? { videoId: clip.id } : null;
}

export type ExamStart = { ok: true; deadline: number; now: number } | { ok: false; error: "closed" | "limit" | "review" };

async function examGate(lessonId: number) {
  const ctx = await openLesson(lessonId);
  if (!ctx || ctx.lesson.type !== "exam" || !ctx.lesson.exam) return { error: "closed" as const };
  const exam = ctx.lesson.exam;
  const before = await listAttempts(ctx.user.id, lessonId);
  if (before.some((a) => a.passed)) return { error: "closed" as const };
  if (before.some((a) => a.status === "review")) return { error: "review" as const };
  if (exam.maxAttempts !== null && before.length >= exam.maxAttempts) return { error: "limit" as const };
  return { ctx, exam, before };
}

/** Starts the exam clock on the server. The deadline is every question's time added up, plus a small grace. */
export async function startExamAction(lessonId: number): Promise<ExamStart> {
  const g = await examGate(lessonId);
  if ("error" in g) return { ok: false, error: g.error! };
  const session = await startExamSession(g.ctx.user.id, lessonId, examSeconds(g.exam));
  return { ok: true, deadline: session.deadline, now: Date.now() };
}

export type ExamSubmitResult =
  | { ok: false; error: "closed" | "limit" | "review" | "expired" }
  | {
      ok: true;
      percent: number;
      score: number;
      total: number;
      passed: boolean;
      needsReview: boolean;
      results: QuestionResult[];
      /** Right answers are shown once the student passes or has no attempts left. */
      reveal?: Record<string, Reveal>;
      attemptsLeft: number | null;
      certificate?: string;
    };

/** Grades a timed attempt. Questions left unanswered because their time ran out count as wrong. */
export async function submitExamAction(lessonId: number, locale: string, slug: string, answers: Answers): Promise<ExamSubmitResult> {
  const g = await examGate(lessonId);
  if ("error" in g) return { ok: false, error: g.error! };
  const { ctx, exam, before } = g;
  const clock = await closeExamSession(ctx.user.id, lessonId);
  if (clock === "missing") return { ok: false, error: "closed" };
  if (clock === "expired") {
    // a late submit still uses up the attempt, so the timer cannot be dodged
    await recordAttempt(ctx.user.id, lessonId, gradeExam(exam, {}, Object.fromEntries(exam.questions.map((q) => [q.id, 0]))), {});
    refresh(locale, slug);
    return { ok: false, error: "expired" };
  }

  const result = gradeExam(exam, answers);
  await recordAttempt(ctx.user.id, lessonId, result, answers);
  let certificate: string | undefined;
  if (result.passed) {
    await setLessonDone(ctx.user.id, lessonId, true);
    certificate = (await ensureCertificate(ctx.user.id, ctx.course.id))?.code;
  }
  const used = before.length + 1;
  const attemptsLeft = exam.maxAttempts === null ? null : Math.max(0, exam.maxAttempts - used);
  const show = !result.needsReview && (result.passed || attemptsLeft === 0);
  const reveal = show
    ? Object.fromEntries(
        exam.questions.flatMap((q) => {
          const r = revealFor(q);
          return r ? [[q.id, r] as const] : [];
        }),
      )
    : undefined;
  refresh(locale, slug);
  return { ok: true, ...result, reveal, attemptsLeft, certificate };
}
