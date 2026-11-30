import type { Row } from "@libsql/client";
import type { Answers, ExamResult } from "../exam";
import { newCode, type Certificate } from "./certificates";
import { EXAM_GRACE_SECONDS, type ExamSession } from "./exams";
import { one, run } from "./shared";
import { getUserById } from "./users";

export const toArticleCert = (r: Row): Certificate => ({
  code: String(r.code),
  userId: Number(r.user_id),
  kind: "article",
  courseId: 0,
  courseSlug: String(r.article_id),
  studentName: String(r.student_name),
  courseTitle: { ar: String(r.title_ar), en: String(r.title_en) },
  issuedAt: String(r.issued_at),
});

export type ArticleAttempt = { id: number; percent: number; score: number; total: number; passed: boolean; createdAt: string };

const toArticleAttempt = (r: Row): ArticleAttempt => ({
  id: Number(r.id),
  percent: Number(r.percent),
  score: Number(r.score),
  total: Number(r.total),
  passed: Boolean(Number(r.passed)),
  createdAt: String(r.created_at),
});

export async function listArticleAttempts(userId: number, articleId: string): Promise<ArticleAttempt[]> {
  return (await run("SELECT * FROM article_attempts WHERE user_id = ? AND article_id = ? ORDER BY id DESC", [userId, articleId])).rows.map(toArticleAttempt);
}

export async function recordArticleAttempt(userId: number, articleId: string, result: ExamResult, answers: Answers): Promise<ArticleAttempt> {
  const res = await run(
    "INSERT INTO article_attempts (user_id, article_id, score, total, percent, passed, answers_json) VALUES (?, ?, ?, ?, ?, ?, ?)",
    [userId, articleId, result.score, result.total, result.percent, result.passed ? 1 : 0, JSON.stringify(answers)],
  );
  return toArticleAttempt((await one("SELECT * FROM article_attempts WHERE id = ?", [Number(res.lastInsertRowid)]))!);
}

/** Same clock rules as course exams: the deadline is the total question time plus a small grace. */
export async function startArticleSession(userId: number, articleId: string, totalSeconds: number, now = Date.now()): Promise<ExamSession> {
  const open = await one("SELECT * FROM article_sessions WHERE user_id = ? AND article_id = ? AND used = 0 AND deadline >= ? ORDER BY id DESC LIMIT 1", [userId, articleId, now]);
  if (open) return { id: Number(open.id), startedAt: Number(open.started_at), deadline: Number(open.deadline) };
  const deadline = now + (totalSeconds + EXAM_GRACE_SECONDS) * 1000;
  const res = await run("INSERT INTO article_sessions (user_id, article_id, started_at, deadline) VALUES (?, ?, ?, ?)", [userId, articleId, now, deadline]);
  return { id: Number(res.lastInsertRowid), startedAt: now, deadline };
}

export async function closeArticleSession(userId: number, articleId: string, now = Date.now()): Promise<"ok" | "expired" | "missing"> {
  const s = await one("SELECT * FROM article_sessions WHERE user_id = ? AND article_id = ? AND used = 0 ORDER BY id DESC LIMIT 1", [userId, articleId]);
  if (!s) return "missing";
  await run("UPDATE article_sessions SET used = 1 WHERE id = ?", [Number(s.id)]);
  return now <= Number(s.deadline) ? "ok" : "expired";
}

async function findArticleCert(userId: number, articleId: string): Promise<Certificate | undefined> {
  const r = await one("SELECT * FROM article_certificates WHERE user_id = ? AND article_id = ?", [userId, articleId]);
  return r ? toArticleCert(r) : undefined;
}

export async function getArticleCertificate(userId: number, articleId: string): Promise<Certificate | undefined> {
  return findArticleCert(userId, articleId);
}

/** Issues the article certificate once, after a passed attempt. The title is stored so it survives later edits. */
export async function ensureArticleCertificate(userId: number, articleId: string, title: { en: string; ar: string }): Promise<Certificate | undefined> {
  const existing = await findArticleCert(userId, articleId);
  if (existing) return existing;
  if (!(await listArticleAttempts(userId, articleId)).some((a) => a.passed)) return undefined;
  const user = await getUserById(userId);
  if (!user) return undefined;
  for (let i = 0; i < 5; i++) {
    const code = newCode();
    // codes are shared with course certificates, so check both tables
    if (await one("SELECT 1 FROM certificates WHERE code = ?", [code])) continue;
    try {
      await run("INSERT INTO article_certificates (code, user_id, article_id, title_en, title_ar, student_name) VALUES (?, ?, ?, ?, ?, ?)", [code, userId, articleId, title.en, title.ar, user.name]);
      break;
    } catch (e) {
      if (!(e instanceof Error && /UNIQUE/i.test(e.message))) throw e;
      const raced = await findArticleCert(userId, articleId);
      if (raced) return raced;
    }
  }
  return findArticleCert(userId, articleId);
}
