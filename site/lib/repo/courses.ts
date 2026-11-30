import { COURSE_COVERS } from "@/content/course-covers";
import type { Course, CourseFormat, Module } from "@/content/courses";
import type { InValue, Row } from "@libsql/client";
import { ensureBooted } from "../boot";
import { db } from "../db";
import { num, one, run, str } from "./shared";

const COURSE_SELECT = `SELECT c.*, (SELECT COUNT(*) FROM lessons l JOIN modules m ON m.id = l.module_id WHERE m.course_id = c.id) AS lesson_count FROM courses c`;

export type DbCourse = Course & { id: number };

function toCourse(r: Row): DbCourse {
  const outline = r.outline_json ? (JSON.parse(String(r.outline_json)) as Module[]) : [];
  const next = r.next_en || r.next_ar ? { ar: String(r.next_ar ?? ""), en: String(r.next_en ?? "") } : undefined;
  return {
    id: Number(r.id),
    slug: String(r.slug),
    kind: r.kind === "series" ? "series" : "workshop",
    free: Boolean(Number(r.free)),
    format: String(r.format || "online").split(",").filter(Boolean) as CourseFormat[],
    certificate: Boolean(Number(r.certificate)),
    status: r.status === "enrolling" ? "enrolling" : "waitlist",
    next,
    lastHeld: str(r.last_held),
    priceEgp: num(r.price_egp),
    discountPercent: num(r.discount_percent),
    discountEnds: str(r.discount_ends),
    title: { ar: String(r.title_ar), en: String(r.title_en) },
    summary: { ar: String(r.summary_ar), en: String(r.summary_en) },
    audience: { ar: String(r.audience_ar), en: String(r.audience_en) },
    modules: outline,
    source: str(r.source_url) ?? "",
    // an uploaded cover wins; Peak's three courses have a default photo until then
    coverUrl: r.cover_media_id ? `/api/media/${Number(r.cover_media_id)}` : COURSE_COVERS[String(r.slug)]?.image,
    lessonCount: Number(r.lesson_count ?? 0),
    published: Boolean(Number(r.published)),
  };
}

export async function listCourses(opts: { publishedOnly?: boolean } = {}): Promise<DbCourse[]> {
  const where = opts.publishedOnly ? "WHERE c.published = 1" : "";
  return (await run(`${COURSE_SELECT} ${where} ORDER BY c.position, c.id`)).rows.map(toCourse);
}

export async function getCourseBySlug(slug: string, opts: { publishedOnly?: boolean } = {}): Promise<DbCourse | undefined> {
  const r = await one(`${COURSE_SELECT} WHERE c.slug = ? ${opts.publishedOnly ? "AND c.published = 1" : ""}`, [slug]);
  return r ? toCourse(r) : undefined;
}

export async function getCourseById(id: number): Promise<DbCourse | undefined> {
  const r = await one(`${COURSE_SELECT} WHERE c.id = ?`, [id]);
  return r ? toCourse(r) : undefined;
}

export type CourseInput = {
  slug: string;
  titleEn: string;
  titleAr: string;
  summaryEn?: string;
  summaryAr?: string;
  audienceEn?: string;
  audienceAr?: string;
  kind?: "series" | "workshop";
  free?: boolean;
  priceEgp?: number | null;
  discountPercent?: number | null;
  discountEnds?: string | null;
  status?: "enrolling" | "waitlist";
  nextEn?: string;
  nextAr?: string;
  lastHeld?: string;
  format?: CourseFormat[];
  certificate?: boolean;
  sourceUrl?: string;
  outline?: Module[];
  coverMediaId?: number | null;
};

/** published: create it already published, in the same statement (used by the first-run seed). */
export async function createCourse(i: CourseInput, published = false): Promise<DbCourse> {
  const pos = Number((await one("SELECT COALESCE(MAX(position), 0) + 1 AS p FROM courses"))?.p ?? 1);
  const res = await run(
    `INSERT INTO courses (slug, kind, free, price_egp, status, next_ar, next_en, last_held, title_ar, title_en, summary_ar, summary_en,
      audience_ar, audience_en, format, certificate, source_url, outline_json, cover_media_id, position, discount_percent, discount_ends, published)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      i.slug, i.kind ?? "workshop", i.free ? 1 : 0, i.priceEgp ?? null, i.status ?? "waitlist", i.nextAr ?? null, i.nextEn ?? null, i.lastHeld ?? null,
      i.titleAr, i.titleEn, i.summaryAr ?? "", i.summaryEn ?? "", i.audienceAr ?? "", i.audienceEn ?? "", (i.format ?? ["online"]).join(","),
      i.certificate ? 1 : 0, i.sourceUrl ?? null, i.outline ? JSON.stringify(i.outline) : null, i.coverMediaId ?? null, pos, i.discountPercent ?? null, i.discountEnds || null, published ? 1 : 0,
    ],
  );
  return (await getCourseById(Number(res.lastInsertRowid)))!;
}

export async function updateCourse(id: number, i: Partial<CourseInput>): Promise<void> {
  const map: Record<string, [string, InValue]> = {
    slug: ["slug", i.slug ?? null],
    kind: ["kind", i.kind ?? null],
    free: ["free", i.free ? 1 : 0],
    priceEgp: ["price_egp", i.priceEgp ?? null],
    discountPercent: ["discount_percent", i.discountPercent ?? null],
    discountEnds: ["discount_ends", i.discountEnds || null],
    status: ["status", i.status ?? null],
    nextEn: ["next_en", i.nextEn ?? null],
    nextAr: ["next_ar", i.nextAr ?? null],
    lastHeld: ["last_held", i.lastHeld ?? null],
    titleEn: ["title_en", i.titleEn ?? null],
    titleAr: ["title_ar", i.titleAr ?? null],
    summaryEn: ["summary_en", i.summaryEn ?? null],
    summaryAr: ["summary_ar", i.summaryAr ?? null],
    audienceEn: ["audience_en", i.audienceEn ?? null],
    audienceAr: ["audience_ar", i.audienceAr ?? null],
    format: ["format", i.format ? i.format.join(",") : null],
    certificate: ["certificate", i.certificate ? 1 : 0],
    sourceUrl: ["source_url", i.sourceUrl ?? null],
    coverMediaId: ["cover_media_id", i.coverMediaId ?? null],
  };
  const sets: string[] = [];
  const args: InValue[] = [];
  for (const key of Object.keys(i) as (keyof CourseInput)[]) {
    const m = map[key];
    if (m) {
      sets.push(`${m[0]} = ?`);
      args.push(m[1]);
    }
  }
  if (sets.length === 0) return;
  await run(`UPDATE courses SET ${sets.join(", ")} WHERE id = ?`, [...args, id]);
}

export async function setPublished(id: number, published: boolean) {
  await run("UPDATE courses SET published = ? WHERE id = ?", [published ? 1 : 0, id]);
}

export async function deleteCourse(id: number) {
  await ensureBooted();
  const d = await db();
  await d.batch(
    [
      { sql: "DELETE FROM progress WHERE lesson_id IN (SELECT l.id FROM lessons l JOIN modules m ON m.id = l.module_id WHERE m.course_id = ?)", args: [id] },
      { sql: "DELETE FROM lesson_watch WHERE lesson_id IN (SELECT l.id FROM lessons l JOIN modules m ON m.id = l.module_id WHERE m.course_id = ?)", args: [id] },
      { sql: "DELETE FROM lessons WHERE module_id IN (SELECT id FROM modules WHERE course_id = ?)", args: [id] },
      { sql: "DELETE FROM modules WHERE course_id = ?", args: [id] },
      { sql: "DELETE FROM enrollments WHERE course_id = ?", args: [id] },
      { sql: "DELETE FROM courses WHERE id = ?", args: [id] },
    ],
    "write",
  );
}
