import type { Row } from "@libsql/client";
import { randomBytes } from "node:crypto";
import { toArticleCert } from "./article-exams";
import { getCourseById } from "./courses";
import { courseProgress } from "./progress";
import { one, run } from "./shared";
import { getUserById } from "./users";

export type Certificate = {
  code: string;
  userId: number;
  /** "course" for a finished course, "article" for a passed article exam. */
  kind: "course" | "article";
  courseId: number;
  /** Course slug, or the article id for article certificates. */
  courseSlug: string;
  studentName: string;
  courseTitle: { ar: string; en: string };
  issuedAt: string;
};

const CERT_SELECT = "SELECT k.*, c.title_ar, c.title_en, c.slug FROM certificates k JOIN courses c ON c.id = k.course_id";

const toCert = (r: Row): Certificate => ({
  code: String(r.code),
  userId: Number(r.user_id),
  kind: "course",
  courseId: Number(r.course_id),
  courseSlug: String(r.slug),
  studentName: String(r.student_name),
  courseTitle: { ar: String(r.title_ar), en: String(r.title_en) },
  issuedAt: String(r.issued_at),
});

export function newCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const chars = [...randomBytes(8)].map((b) => alphabet[b % alphabet.length]).join("");
  return "PP-" + chars.slice(0, 4) + "-" + chars.slice(4, 8);
}

async function findCert(userId: number, courseId: number) {
  const r = await one(CERT_SELECT + " WHERE k.user_id = ? AND k.course_id = ?", [userId, courseId]);
  return r ? toCert(r) : undefined;
}

/** Issues the course certificate once every lesson is complete. Safe to call after every completion. */
export async function ensureCertificate(userId: number, courseId: number): Promise<Certificate | undefined> {
  const existing = await findCert(userId, courseId);
  if (existing) return existing;
  const course = await getCourseById(courseId);
  if (!course?.certificate) return undefined;
  const p = await courseProgress(userId, courseId);
  if (p.total === 0 || p.done < p.total) return undefined;
  const user = await getUserById(userId);
  if (!user) return undefined;
  for (let i = 0; i < 5; i++) {
    try {
      await run("INSERT INTO certificates (code, user_id, course_id, student_name) VALUES (?, ?, ?, ?)", [newCode(), userId, courseId, user.name]);
      break;
    } catch (e) {
      if (!(e instanceof Error && /UNIQUE/i.test(e.message))) throw e;
      const raced = await findCert(userId, courseId);
      if (raced) return raced;
    }
  }
  return findCert(userId, courseId);
}

export async function getCertificateByCode(code: string): Promise<Certificate | undefined> {
  const c = code.trim().toUpperCase();
  const r = await one(CERT_SELECT + " WHERE k.code = ?", [c]);
  if (r) return toCert(r);
  const a = await one("SELECT * FROM article_certificates WHERE code = ?", [c]);
  return a ? toArticleCert(a) : undefined;
}

export async function listCertificates(userId: number): Promise<Certificate[]> {
  const courses = (await run(CERT_SELECT + " WHERE k.user_id = ? ORDER BY k.id DESC", [userId])).rows.map(toCert);
  const articles = (await run("SELECT * FROM article_certificates WHERE user_id = ? ORDER BY id DESC", [userId])).rows.map(toArticleCert);
  return [...courses, ...articles].sort((x, y) => y.issuedAt.localeCompare(x.issuedAt));
}
