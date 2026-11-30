// @vitest-environment node
import { test, expect, beforeAll } from "vitest";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.PEAK_DB_URL = "file:" + join(mkdtempSync(join(tmpdir(), "peak-db-")), "test.db").replace(/\\/g, "/");

const repo = await import("@/lib/repo");

beforeAll(async () => {
  await repo.listCourses();
});

test("first use seeds the three published courses exactly once", async () => {
  await repo.listCourses();
  const list = await repo.listCourses({ publishedOnly: true });
  expect(list.map((c) => c.slug)).toEqual(["performance-training-series", "advanced-program-design", "science-behind-strength"]);
  expect(list[0].priceEgp).toBe(3600);
  expect(list[0].modules.length).toBe(3);
});

test("users: create, find by email (case-insensitive), reject duplicates", async () => {
  const u = await repo.createUser({ email: "Sara@Example.com", name: "Sara", passwordHash: "x", role: "student" });
  expect(u.email).toBe("sara@example.com");
  expect((await repo.getUserByEmail("SARA@example.com"))?.id).toBe(u.id);
  await expect(repo.createUser({ email: "sara@example.com", name: "S", passwordHash: "x", role: "student" })).rejects.toThrow();
});

test("course editor flow: create course, module, lessons in order, then publish", async () => {
  const c = await repo.createCourse({ slug: "draft-one", titleEn: "Draft", titleAr: "مسودة" });
  expect((await repo.getCourseBySlug("draft-one", { publishedOnly: true }))).toBeUndefined();
  const m = await repo.addModule(c.id, { titleEn: "Basics", titleAr: "الأساسيات" });
  const l1 = await repo.addLesson(m.id, { type: "article", titleEn: "Read me", titleAr: "اقرأني", bodyEn: "# Hello" });
  const l2 = await repo.addLesson(m.id, { type: "video", titleEn: "Watch", titleAr: "شاهد", videoUrl: "https://www.youtube.com/watch?v=abc" });
  const tree = await repo.getCurriculum(c.id);
  expect(tree[0].lessons.map((l) => l.id)).toEqual([l1.id, l2.id]);
  await repo.moveLesson(l2.id, -1);
  expect((await repo.getCurriculum(c.id))[0].lessons.map((l) => l.id)).toEqual([l2.id, l1.id]);
  await repo.setPublished(c.id, true);
  expect((await repo.getCourseBySlug("draft-one", { publishedOnly: true }))?.lessonCount).toBe(2);
});

test("enrollment and progress: grant, check, complete, percent, revoke", async () => {
  const u = await repo.createUser({ email: "p@example.com", name: "P", passwordHash: "x", role: "student" });
  const c = (await repo.getCourseBySlug("draft-one"))!;
  expect(await repo.isEnrolled(u.id, c.id)).toBe(false);
  await repo.grantAccess(u.id, c.id, 1);
  await repo.grantAccess(u.id, c.id, 1); // idempotent
  expect(await repo.isEnrolled(u.id, c.id)).toBe(true);
  const lessons = (await repo.getCurriculum(c.id)).flatMap((m) => m.lessons);
  await repo.setLessonDone(u.id, lessons[0].id, true);
  await repo.setLessonDone(u.id, lessons[0].id, true);
  expect(await repo.courseProgress(u.id, c.id)).toEqual({ done: 1, total: 2, percent: 50 });
  await repo.setLessonDone(u.id, lessons[0].id, false);
  expect((await repo.courseProgress(u.id, c.id)).percent).toBe(0);
  await repo.revokeAccess(u.id, c.id);
  expect(await repo.isEnrolled(u.id, c.id)).toBe(false);
});

test("deleting a course removes its modules, lessons and progress", async () => {
  const c = (await repo.getCourseBySlug("draft-one"))!;
  await repo.deleteCourse(c.id);
  expect(await repo.getCourseBySlug("draft-one")).toBeUndefined();
  expect(await repo.getCurriculum(c.id)).toEqual([]);
});

test("only required lessons count toward finishing a course, and finishing has a date", async () => {
  const u = await repo.createUser({ email: "req@example.com", name: "R", passwordHash: "x", role: "student" });
  const c = await repo.createCourse({ slug: "req-one", titleEn: "Req", titleAr: "مطلوب" });
  const m = await repo.addModule(c.id, { titleEn: "M", titleAr: "و", descriptionEn: "What this module covers" });
  const a = await repo.addLesson(m.id, { type: "video", titleEn: "A", titleAr: "أ", mediaId: null, durationSec: 479 });
  const extra = await repo.addLesson(m.id, { type: "article", titleEn: "Extra", titleAr: "إضافي", required: false });
  const tree = await repo.getCurriculum(c.id);
  expect(tree[0].description.en).toBe("What this module covers");
  expect(tree[0].lessons.map((l) => [l.required, l.durationSec])).toEqual([[true, 479], [false, undefined]]);
  expect(await repo.courseProgress(u.id, c.id)).toMatchObject({ done: 0, total: 1, completedAt: undefined });
  await repo.setLessonDone(u.id, a.id, true);
  const p = await repo.courseProgress(u.id, c.id);
  expect(p).toMatchObject({ done: 1, total: 1, percent: 100 });
  expect(p.completedAt).toMatch(/^\d{4}-\d{2}-\d{2}/);
  await repo.setLessonDone(u.id, extra.id, true);
  expect((await repo.courseProgress(u.id, c.id)).total).toBe(1);
});

test("watch positions are kept per lesson, and continuing opens the right lesson", async () => {
  const u = await repo.createUser({ email: "watch@example.com", name: "W", passwordHash: "x", role: "student" });
  const c = await repo.createCourse({ slug: "watch-one", titleEn: "Watch", titleAr: "شاهد" });
  const m = await repo.addModule(c.id, { titleEn: "M", titleAr: "و" });
  const ids: number[] = [];
  for (const n of ["1", "2", "3"]) ids.push((await repo.addLesson(m.id, { type: "video", titleEn: n, titleAr: n })).id);
  // nothing touched yet: the first lesson
  expect(await repo.resumeLessonId(u.id, c.id, ids, [])).toBe(ids[0]);
  await repo.saveWatchPosition(u.id, ids[1], 61.26);
  await repo.saveWatchPosition(u.id, ids[1], 95.04);
  expect(await repo.watchPositions(u.id, c.id)).toEqual({ [ids[1]]: 95 });
  // the half-watched lesson is where they pick up
  expect(await repo.resumeLessonId(u.id, c.id, ids, [])).toBe(ids[1]);
  // once it is done, the next unfinished lesson after it
  await repo.setLessonDone(u.id, ids[1], true);
  expect(await repo.resumeLessonId(u.id, c.id, ids, [ids[1]])).toBe(ids[2]);
  // deleting the lesson clears its watch position
  await repo.deleteLesson(ids[1]);
  expect(await repo.watchPositions(u.id, c.id)).toEqual({});
});
