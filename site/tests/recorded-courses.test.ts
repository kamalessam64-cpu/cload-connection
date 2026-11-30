// @vitest-environment node
import { test, expect } from "vitest";
import { existsSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// the real exams are encrypted; these checks run wherever the key is available
const key = /^EXAMS_KEY=(\S+)/m.exec(existsSync(".env.local") ? readFileSync(".env.local", "utf8") : "")?.[1];
if (key) process.env.EXAMS_KEY = key;

process.env.PEAK_DB_URL = "file:" + join(mkdtempSync(join(tmpdir(), "peak-recorded-")), "test.db").replace(/\\/g, "/");
const { ensureBooted } = await import("@/lib/boot");
const { seedRecordedCourses } = await import("@/lib/seed");
const repo = await import("@/lib/repo");
const { RECORDED_COURSES } = await import("@/content/recorded-courses");
const { parseExam } = await import("@/lib/exam");
const { parseVideoUrl } = await import("@/lib/video");
const { recordedExams } = await import("@/lib/recorded-exams");
const exams = recordedExams() ?? {};

test.skipIf(!key)("each recorded workshop is a free course: one lesson per chapter, then a final exam", async () => {
  await ensureBooted();
  for (const rc of RECORDED_COURSES) {
    const course = (await repo.getCourseBySlug(rc.slug))!;
    expect(course.free).toBe(true);
    expect(course.priceEgp ?? null).toBeNull();
    const tree = await repo.getCurriculum(course.id!);
    expect(tree.map((m) => m.title.en)).toEqual([...rc.modules.map((m) => m.title.en), "Final exam"]);
    const videos = tree.flatMap((m) => m.lessons).filter((l) => l.type === "video");
    expect(videos).toHaveLength(rc.modules.flatMap((m) => m.lessons).length);
    // each lesson plays only its own part of the video, and the parts cover it end to end without gaps
    let at = 0;
    for (const l of videos) {
      const embed = parseVideoUrl(l.videoUrl!)!.embedUrl;
      const [start, end] = [Number(/start=(\d+)/.exec(embed)?.[1] ?? 0), Number(/end=(\d+)/.exec(embed)![1])];
      expect(start).toBe(at);
      expect(l.durationSec).toBe(end - start);
      expect(l.body.ar && l.body.en).toBeTruthy();
      at = end;
    }
    const exam = tree.at(-1)!.lessons[0];
    expect(exam.type).toBe("exam");
    expect(exam.exam?.questions).toHaveLength(exams[rc.slug].questions.length);
  }
});

test.skipIf(!key)("every exam question is valid and bilingual", () => {
  for (const rc of RECORDED_COURSES) {
    const parsed = parseExam(JSON.stringify(exams[rc.slug]))!;
    expect(parsed.questions).toHaveLength(exams[rc.slug].questions.length);
    for (const q of exams[rc.slug].questions) {
      expect(q.text.ar && q.text.en).toBeTruthy();
      for (const o of q.options ?? []) expect(o.text.ar && o.text.en).toBeTruthy();
    }
  }
});

test.skipIf(!key)("it runs once, and never touches a course the admin already built lessons for", async () => {
  const course = (await repo.getCourseBySlug("advanced-program-design"))!;
  const before = (await repo.getCurriculum(course.id!)).flatMap((m) => m.lessons).length;
  await seedRecordedCourses();
  expect((await repo.getCurriculum(course.id!)).flatMap((m) => m.lessons)).toHaveLength(before);
});
