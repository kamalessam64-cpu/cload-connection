import type { Row } from "@libsql/client";
import { db } from "../db";
import { parseExam, type Exam } from "../exam";
import { num, one, run, str } from "./shared";

export type LessonType = "video" | "article" | "file" | "exam";

export type Lesson = {
  id: number;
  moduleId: number;
  position: number;
  type: LessonType;
  title: { ar: string; en: string };
  body: { ar: string; en: string };
  mediaId?: number;
  videoUrl?: string;
  durationMin?: number;
  /** the real video length, read from the uploaded file when the admin saves the lesson */
  durationSec?: number;
  /** required lessons count toward finishing the course and its certificate */
  required: boolean;
  freePreview: boolean;
  exam?: Exam;
};

export type CurriculumModule = { id: number; courseId: number; position: number; title: { ar: string; en: string }; description: { ar: string; en: string }; lessons: Lesson[] };

const toLesson = (r: Row): Lesson => ({
  id: Number(r.id),
  moduleId: Number(r.module_id),
  position: Number(r.position),
  type: (["video", "file", "exam"].includes(String(r.type)) ? String(r.type) : "article") as LessonType,
  title: { ar: String(r.title_ar), en: String(r.title_en) },
  body: { ar: String(r.body_ar ?? ""), en: String(r.body_en ?? "") },
  mediaId: num(r.media_id),
  videoUrl: str(r.video_url),
  durationMin: num(r.duration_min),
  durationSec: num(r.duration_sec),
  required: r.required === undefined || r.required === null ? true : Boolean(Number(r.required)),
  freePreview: Boolean(Number(r.free_preview)),
  exam: r.exam_json ? (parseExam(String(r.exam_json)) ?? undefined) : undefined,
});

export async function getCurriculum(courseId: number): Promise<CurriculumModule[]> {
  const mods = (await run("SELECT * FROM modules WHERE course_id = ? ORDER BY position, id", [courseId])).rows;
  const lessons = (
    await run("SELECT l.* FROM lessons l JOIN modules m ON m.id = l.module_id WHERE m.course_id = ? ORDER BY l.position, l.id", [courseId])
  ).rows.map(toLesson);
  return mods.map((m) => ({
    id: Number(m.id),
    courseId: Number(m.course_id),
    position: Number(m.position),
    title: { ar: String(m.title_ar), en: String(m.title_en) },
    description: { ar: String(m.description_ar ?? ""), en: String(m.description_en ?? "") },
    lessons: lessons.filter((l) => l.moduleId === Number(m.id)),
  }));
}

type ModuleInput = { titleEn: string; titleAr: string; descriptionEn?: string; descriptionAr?: string };

export async function addModule(courseId: number, i: ModuleInput) {
  const pos = Number((await one("SELECT COALESCE(MAX(position), 0) + 1 AS p FROM modules WHERE course_id = ?", [courseId]))?.p ?? 1);
  const res = await run("INSERT INTO modules (course_id, position, title_ar, title_en, description_ar, description_en) VALUES (?, ?, ?, ?, ?, ?)", [
    courseId, pos, i.titleAr, i.titleEn, i.descriptionAr ?? "", i.descriptionEn ?? "",
  ]);
  return { id: Number(res.lastInsertRowid) };
}

export async function updateModule(id: number, i: ModuleInput) {
  await run("UPDATE modules SET title_en = ?, title_ar = ?, description_en = ?, description_ar = ? WHERE id = ?", [i.titleEn, i.titleAr, i.descriptionEn ?? "", i.descriptionAr ?? "", id]);
}

export async function deleteModule(id: number) {
  await db().then((d) =>
    d.batch(
      [
        { sql: "DELETE FROM progress WHERE lesson_id IN (SELECT id FROM lessons WHERE module_id = ?)", args: [id] },
        { sql: "DELETE FROM lesson_watch WHERE lesson_id IN (SELECT id FROM lessons WHERE module_id = ?)", args: [id] },
        { sql: "DELETE FROM lessons WHERE module_id = ?", args: [id] },
        { sql: "DELETE FROM modules WHERE id = ?", args: [id] },
      ],
      "write",
    ),
  );
}

export type LessonInput = {
  type: LessonType;
  titleEn: string;
  titleAr: string;
  bodyEn?: string;
  bodyAr?: string;
  mediaId?: number | null;
  videoUrl?: string | null;
  durationMin?: number | null;
  durationSec?: number | null;
  required?: boolean;
  freePreview?: boolean;
  examJson?: string | null;
};

export async function addLesson(moduleId: number, i: LessonInput) {
  const pos = Number((await one("SELECT COALESCE(MAX(position), 0) + 1 AS p FROM lessons WHERE module_id = ?", [moduleId]))?.p ?? 1);
  const res = await run(
    `INSERT INTO lessons (module_id, position, type, title_ar, title_en, body_ar, body_en, media_id, video_url, duration_min, duration_sec, required, free_preview, exam_json)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [moduleId, pos, i.type, i.titleAr, i.titleEn, i.bodyAr ?? "", i.bodyEn ?? "", i.mediaId ?? null, i.videoUrl ?? null, i.durationMin ?? null, i.durationSec ?? null, i.required === false ? 0 : 1, i.freePreview ? 1 : 0, i.type === "exam" ? (i.examJson ?? null) : null],
  );
  return { id: Number(res.lastInsertRowid) };
}

export async function updateLesson(id: number, i: LessonInput) {
  await run(
    `UPDATE lessons SET type = ?, title_ar = ?, title_en = ?, body_ar = ?, body_en = ?, media_id = ?, video_url = ?, duration_min = ?, duration_sec = ?, required = ?, free_preview = ?, exam_json = ? WHERE id = ?`,
    [i.type, i.titleAr, i.titleEn, i.bodyAr ?? "", i.bodyEn ?? "", i.mediaId ?? null, i.videoUrl ?? null, i.durationMin ?? null, i.durationSec ?? null, i.required === false ? 0 : 1, i.freePreview ? 1 : 0, i.type === "exam" ? (i.examJson ?? null) : null, id],
  );
}

export async function deleteLesson(id: number) {
  await db().then((d) =>
    d.batch(
      [
        { sql: "DELETE FROM progress WHERE lesson_id = ?", args: [id] },
        { sql: "DELETE FROM lesson_watch WHERE lesson_id = ?", args: [id] },
        { sql: "DELETE FROM lessons WHERE id = ?", args: [id] },
      ],
      "write",
    ),
  );
}

export async function getLesson(id: number): Promise<(Lesson & { courseId: number }) | undefined> {
  const r = await one("SELECT l.*, m.course_id AS course_id FROM lessons l JOIN modules m ON m.id = l.module_id WHERE l.id = ?", [id]);
  return r ? { ...toLesson(r), courseId: Number(r.course_id) } : undefined;
}

/** dir -1 moves the lesson up, +1 moves it down, inside its module. */
export async function moveLesson(id: number, dir: -1 | 1) {
  const me = await one("SELECT id, module_id, position FROM lessons WHERE id = ?", [id]);
  if (!me) return;
  const neighbor = await one(
    dir < 0
      ? "SELECT id, position FROM lessons WHERE module_id = ? AND (position < ? OR (position = ? AND id < ?)) ORDER BY position DESC, id DESC LIMIT 1"
      : "SELECT id, position FROM lessons WHERE module_id = ? AND (position > ? OR (position = ? AND id > ?)) ORDER BY position ASC, id ASC LIMIT 1",
    [me.module_id as number, me.position as number, me.position as number, id],
  );
  if (!neighbor) return;
  const d = await db();
  await d.batch(
    [
      { sql: "UPDATE lessons SET position = ? WHERE id = ?", args: [Number(neighbor.position), id] },
      { sql: "UPDATE lessons SET position = ? WHERE id = ?", args: [Number(me.position), Number(neighbor.id)] },
    ],
    "write",
  );
  // equal positions would make the swap a no-op, so renumber the module to be safe
  await renumberLessons(Number(me.module_id), dir, id, Number(neighbor.id));
}

async function renumberLessons(moduleId: number, dir: -1 | 1, id: number, neighborId: number) {
  const rows = (await run("SELECT id FROM lessons WHERE module_id = ? ORDER BY position, id", [moduleId])).rows.map((r) => Number(r.id));
  const a = rows.indexOf(id);
  const b = rows.indexOf(neighborId);
  const wantBefore = dir < 0;
  if ((wantBefore && a > b) || (!wantBefore && a < b)) [rows[a], rows[b]] = [rows[b], rows[a]];
  const d = await db();
  await d.batch(rows.map((rid, i) => ({ sql: "UPDATE lessons SET position = ? WHERE id = ?", args: [i + 1, rid] })), "write");
}

/** dir -1 moves the module up, +1 moves it down, inside its course. */
export async function moveModule(courseId: number, id: number, dir: -1 | 1) {
  const ids = (await run("SELECT id FROM modules WHERE course_id = ? ORDER BY position, id", [courseId])).rows.map((r) => Number(r.id));
  const i = ids.indexOf(id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= ids.length) return;
  [ids[i], ids[j]] = [ids[j], ids[i]];
  const d = await db();
  await d.batch(ids.map((mid, k) => ({ sql: "UPDATE modules SET position = ? WHERE id = ?", args: [k + 1, mid] })), "write");
}
