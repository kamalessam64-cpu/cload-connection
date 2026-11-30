"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { getArticle } from "@/lib/content";
import { examSeconds, gradeExam, parseExam, revealFor, type Answers } from "@/lib/exam";
import { ensureArticleCertificate, listArticleAttempts, recordArticleAttempt, startArticleSession, closeArticleSession } from "@/lib/repo";
import type { ExamStart, ExamSubmitResult } from "../learn/actions";

/** Any signed-in reader can take an article's exam until they pass it (or run out of attempts, if the admin set a limit). */
async function gate(articleId: string) {
  const user = await getCurrentUser();
  if (!user) return { error: "closed" as const };
  const article = await getArticle(articleId);
  const exam = article ? parseExam(article.exam) : null;
  if (!article || !exam) return { error: "closed" as const };
  const before = await listArticleAttempts(user.id, articleId);
  if (before.some((a) => a.passed)) return { error: "closed" as const };
  if (exam.maxAttempts !== null && before.length >= exam.maxAttempts) return { error: "limit" as const };
  return { user, article, exam, before };
}

export async function startArticleExamAction(articleId: string): Promise<ExamStart> {
  const g = await gate(articleId);
  if ("error" in g) return { ok: false, error: g.error! };
  const s = await startArticleSession(g.user.id, articleId, examSeconds(g.exam));
  return { ok: true, deadline: s.deadline, now: Date.now() };
}

export async function submitArticleExamAction(articleId: string, locale: string, answers: Answers): Promise<ExamSubmitResult> {
  const g = await gate(articleId);
  if ("error" in g) return { ok: false, error: g.error! };
  const { user, article, exam, before } = g;
  const clock = await closeArticleSession(user.id, articleId);
  if (clock === "missing") return { ok: false, error: "closed" };
  if (clock === "expired") {
    // a late submit still counts as a failed attempt, so the timer cannot be dodged
    await recordArticleAttempt(user.id, articleId, gradeExam(exam, {}), {});
    revalidatePath(`/${locale}/hub/${articleId}`);
    return { ok: false, error: "expired" };
  }
  const result = gradeExam(exam, answers);
  await recordArticleAttempt(user.id, articleId, result, answers);
  const certificate = result.passed ? (await ensureArticleCertificate(user.id, articleId, article.title))?.code : undefined;
  const attemptsLeft = exam.maxAttempts === null ? null : Math.max(0, exam.maxAttempts - before.length - 1);
  const show = result.passed || attemptsLeft === 0;
  const reveal = show ? Object.fromEntries(exam.questions.flatMap((q) => (revealFor(q) ? [[q.id, revealFor(q)!] as const] : []))) : undefined;
  revalidatePath(`/${locale}/hub/${articleId}`);
  revalidatePath(`/${locale}/account`);
  return { ok: true, ...result, reveal, attemptsLeft, certificate };
}
