import { courses as seedCourses } from "@/content/courses";
import { RECORDED_COURSES } from "@/content/recorded-courses";
import { recordedExams } from "./recorded-exams";
import { db } from "./db";
import { createCourse } from "./repo";

const DONE = "seed:courses";

/**
 * Adds Peak's three real courses on the first run. Each course is created already published in a single
 * statement, and a marker is saved only after all of them exist, so a process that stops halfway (for example
 * a build worker) cannot leave a course behind as an unpublished draft: the next start adds what is missing.
 * Once the marker is saved, a course the admin deletes is never added back.
 */
export async function seedIfEmpty(): Promise<void> {
  const d = await db();
  if ((await d.execute({ sql: "SELECT 1 FROM app_meta WHERE key = ?", args: [DONE] })).rows.length) return;
  const existing = new Set((await d.execute("SELECT slug FROM courses")).rows.map((r) => String(r.slug)));
  for (const c of seedCourses) {
    if (existing.has(c.slug)) continue;
    try {
      await createCourse(
        {
          slug: c.slug,
          kind: c.kind,
          free: c.free,
          priceEgp: c.priceEgp ?? null,
          status: c.status,
          nextEn: c.next?.en,
          nextAr: c.next?.ar,
          lastHeld: c.lastHeld,
          titleEn: c.title.en,
          titleAr: c.title.ar,
          summaryEn: c.summary.en,
          summaryAr: c.summary.ar,
          audienceEn: c.audience.en,
          audienceAr: c.audience.ar,
          format: c.format,
          certificate: c.certificate,
          sourceUrl: c.source,
          outline: c.modules,
        },
        true,
      );
    } catch (e) {
      // another process added it at the same moment; anything else is a real error
      if (!/UNIQUE/i.test(String(e))) throw e;
    }
  }
  await d.execute({ sql: "INSERT OR IGNORE INTO app_meta (key, value) VALUES (?, ?)", args: [DONE, new Date().toISOString()] });
}

/**
 * Turns the two recorded workshops into free courses: one lesson per video chapter (each playing only its
 * part), grouped into sections, with a final exam. It runs once per course, in one transaction, and only on
 * a course that has no lessons yet, so a curriculum the admin built is never touched.
 */
export async function seedRecordedCourses(): Promise<void> {
  const d = await db();
  let exams: ReturnType<typeof recordedExams> | undefined;
  for (const rc of RECORDED_COURSES) {
    const key = `seed:recorded:${rc.slug}`;
    if ((await d.execute({ sql: "SELECT 1 FROM app_meta WHERE key = ?", args: [key] })).rows.length) continue;
    // without the key nothing is marked as done, so the next start with the key adds the courses
    exams ??= recordedExams();
    const exam = exams?.[rc.slug];
    if (!exam) {
      console.error(`[peak] the recorded course ${rc.slug} was not added: EXAMS_KEY is missing or wrong.`);
      continue;
    }
    const tx = await d.transaction("write");
    try {
      const course = (await tx.execute({ sql: "SELECT id FROM courses WHERE slug = ?", args: [rc.slug] })).rows[0];
      const claimed = await tx.execute({ sql: "INSERT OR IGNORE INTO app_meta (key, value) VALUES (?, ?)", args: [key, new Date().toISOString()] });
      const lessons = course
        ? Number((await tx.execute({ sql: "SELECT COUNT(*) AS n FROM lessons l JOIN modules m ON m.id = l.module_id WHERE m.course_id = ?", args: [course.id] })).rows[0].n)
        : 0;
      if (!course || claimed.rowsAffected === 0 || lessons > 0) {
        await tx.commit();
        continue;
      }
      const courseId = Number(course.id);
      await tx.execute({
        sql: `UPDATE courses SET free = 1, price_egp = NULL, discount_percent = NULL, discount_ends = NULL, summary_ar = ?, summary_en = ?,
              audience_ar = ?, audience_en = ?, outline_json = ? WHERE id = ?`,
        args: [rc.summary.ar, rc.summary.en, rc.audience.ar, rc.audience.en, JSON.stringify(rc.outline), courseId],
      });
      // the old outline-only sections make way for the real ones
      await tx.execute({ sql: "DELETE FROM modules WHERE course_id = ?", args: [courseId] });
      const addModule = async (pos: number, title: { ar: string; en: string }, description: { ar: string; en: string }) =>
        Number(
          (
            await tx.execute({
              sql: "INSERT INTO modules (course_id, position, title_ar, title_en, description_ar, description_en) VALUES (?, ?, ?, ?, ?, ?)",
              args: [courseId, pos, title.ar, title.en, description.ar, description.en],
            })
          ).lastInsertRowid,
        );
      for (const [i, m] of rc.modules.entries()) {
        const moduleId = await addModule(i + 1, m.title, m.description);
        for (const [j, l] of m.lessons.entries()) {
          await tx.execute({
            sql: `INSERT INTO lessons (module_id, position, type, title_ar, title_en, body_ar, body_en, video_url, duration_sec, duration_min, required, free_preview)
                  VALUES (?, ?, 'video', ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
            args: [
              moduleId, j + 1, l.title.ar, l.title.en, l.notes.ar, l.notes.en,
              `https://youtu.be/${rc.videoId}?start=${l.start}&end=${l.end}`,
              l.end - l.start, Math.max(1, Math.round((l.end - l.start) / 60)), l.required === false ? 0 : 1,
            ],
          });
        }
      }
      const examModule = await addModule(rc.modules.length + 1, { ar: "الاختبار النهائي", en: "Final exam" }, { ar: "اختبر ما تعلمته واحصل على شهادتك.", en: "Test what you learned and earn your certificate." });
      await tx.execute({
        sql: "INSERT INTO lessons (module_id, position, type, title_ar, title_en, body_ar, body_en, required, free_preview, exam_json) VALUES (?, 1, 'exam', ?, ?, ?, ?, 1, 0, ?)",
        args: [examModule, rc.exam.title.ar, rc.exam.title.en, rc.exam.intro.ar, rc.exam.intro.en, JSON.stringify(exam)],
      });
      await tx.commit();
    } catch (e) {
      await tx.rollback();
      throw e;
    } finally {
      tx.close();
    }
  }
}
