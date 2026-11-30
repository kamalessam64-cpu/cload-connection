// @vitest-environment node
import { test, expect, beforeAll, describe } from "vitest";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { articles } from "@/content/articles";
import { defaultItems, sanitizeItems } from "@/lib/collections";
import { isPastEvent } from "@/lib/content";
import { gradeExam, parseExam } from "@/lib/exam";
import { outline, readingMinutes, renderMarkdown } from "@/lib/markdown";

process.env.PEAK_DB_URL = "file:" + join(mkdtempSync(join(tmpdir(), "peak-hub-")), "test.db").replace(/\\/g, "/");
const repo = await import("@/lib/repo");

let a = 0;
let b = 0;
let c = 0;

beforeAll(async () => {
  a = (await repo.createUser({ email: "a@h.com", name: "Reader A", passwordHash: "x", role: "student" })).id;
  b = (await repo.createUser({ email: "b@h.com", name: "B", passwordHash: "x", role: "student" })).id;
  c = (await repo.createUser({ email: "c@h.com", name: "C", passwordHash: "x", role: "student" })).id;
});

test("event seats run out and nobody registers twice", async () => {
  expect(await repo.registerForEvent(a, "camp", 2)).toBe("registered");
  expect(await repo.registerForEvent(a, "camp", 2)).toBe("already");
  expect(await repo.registerForEvent(b, "camp", 2)).toBe("registered");
  expect(await repo.registerForEvent(c, "camp", 2)).toBe("full");
  expect((await repo.registrationCounts()).camp).toBe(2);
  await repo.cancelRegistration(b, "camp");
  expect(await repo.registerForEvent(c, "camp", 2)).toBe("registered");
  expect(await repo.registerForEvent(c, "open-day", null)).toBe("registered");
  expect(await repo.myRegistrations(c)).toEqual(expect.arrayContaining(["camp", "open-day"]));
});

describe("articles", () => {
  test("every written article ships with a valid exam and a described photo", () => {
    for (const art of articles.filter((x) => x.kind === "article")) {
      const exam = parseExam(art.exam);
      expect(exam, art.id).not.toBeNull();
      expect(exam!.questions.length).toBe(JSON.parse(art.exam).questions.length);
      expect(exam!.questions.every((q) => q.type !== "essay")).toBe(true);
      expect(art.imageAlt.en.length).toBeGreaterThan(30);
      expect(art.imageAlt.ar.length).toBeGreaterThan(20);
      expect(art.imageCredit).toBeTruthy();
    }
  });

  test("the seeded articles survive cleaning with their exams", () => {
    const cleaned = sanitizeItems("articles", defaultItems("articles"));
    const ohsa = cleaned.find((x) => x.id === "overhead-squat-assessment")!;
    expect(parseExam(String(ohsa.exam))?.questions.length).toBe(10);
    expect(ohsa.imageCreditUrl).toMatch(/^https:\/\/www\.pexels\.com\//);
  });

  test("essay questions are dropped from article exams; an exam with nothing left is removed", () => {
    const withEssay = JSON.stringify({
      passMark: 60,
      questions: [
        { id: "e", type: "essay", text: { en: "Explain" } },
        { id: "t", type: "truefalse", text: { en: "True?" }, correct: ["true"] },
      ],
    });
    const [kept] = sanitizeItems("articles", [{ title: { en: "T" }, summary: { en: "S" }, date: "2026-02-03", exam: withEssay }]);
    expect(parseExam(String(kept.exam))?.questions.map((q) => q.id)).toEqual(["t"]);
    const [gone] = sanitizeItems("articles", [{ title: { en: "T" }, summary: { en: "S" }, date: "2026-02-03", exam: JSON.stringify({ questions: [{ id: "e", type: "essay", text: { en: "x" } }] }) }]);
    expect(gone.exam).toBe("");
  });

  test("reading helpers: contents list matches heading ids, photos get captions", () => {
    const md = "### Why this comes first\n\n![A squat](/x.webp \"Side view. Photo: someone\")";
    const html = renderMarkdown(md);
    expect(outline(md)).toEqual([{ id: "why-this-comes-first", text: "Why this comes first" }]);
    expect(html).toContain('id="why-this-comes-first"');
    expect(html).toContain("<figcaption>Side view. Photo: someone</figcaption>");
    expect(readingMinutes("word ".repeat(1000))).toBe(5);
  });
});

test("passing an article exam issues one certificate that verifies by code", async () => {
  const ohsaSeed = articles.find((x) => x.id === "overhead-squat-assessment")!;
  const exam = parseExam(ohsaSeed.exam)!;
  const title = ohsaSeed.title;
  expect(await repo.ensureArticleCertificate(a, ohsaSeed.id, title)).toBeUndefined();
  await repo.recordArticleAttempt(a, ohsaSeed.id, gradeExam(exam, {}), {});
  expect(await repo.ensureArticleCertificate(a, ohsaSeed.id, title)).toBeUndefined();

  const passed = { ...gradeExam(exam, {}), passed: true, percent: 100 };
  await repo.recordArticleAttempt(a, ohsaSeed.id, passed, {});
  const cert = (await repo.ensureArticleCertificate(a, ohsaSeed.id, title))!;
  expect(cert.code).toMatch(/^PP-[A-Z0-9]{4}-[A-Z0-9]{4}$/);
  expect((await repo.ensureArticleCertificate(a, ohsaSeed.id, title))!.code).toBe(cert.code);

  const found = (await repo.getCertificateByCode(cert.code.toLowerCase()))!;
  expect(found).toMatchObject({ kind: "article", studentName: "Reader A", courseSlug: "overhead-squat-assessment" });
  expect(found.courseTitle.en).toBe(title.en);
  expect((await repo.listCertificates(a)).map((x) => x.code)).toContain(cert.code);
});

test("the article exam clock expires", async () => {
  const s = await repo.startArticleSession(b, "x", 10, 1_000_000);
  expect(s.deadline).toBe(1_000_000 + (10 + repo.EXAM_GRACE_SECONDS) * 1000);
  expect(await repo.closeArticleSession(b, "x", s.deadline + 1)).toBe("expired");
  expect(await repo.closeArticleSession(b, "x")).toBe("missing");
});

describe("events", () => {
  test("events turn past by month, or by day when the day is set", () => {
    expect(isPastEvent({ month: "2026-09" }, "2026-10-23")).toBe(true);
    expect(isPastEvent({ month: "2026-10" }, "2026-10-23")).toBe(false);
    expect(isPastEvent({ month: "2026-10", day: 22 }, "2026-10-23")).toBe(true);
    expect(isPastEvent({ month: "2026-11", day: 1 }, "2026-10-23")).toBe(false);
  });

  test("dates and numbers are cleaned", () => {
    const [item] = sanitizeItems("events", [{ id: "new-x", title: { en: "Camp" }, summary: { en: "S" }, month: "2026-12", day: "7", seats: "-3", priceEgp: "abc", link: "javascript:alert(1)" }]);
    expect(item).toMatchObject({ id: "camp", day: "7", seats: "", priceEgp: "", link: "" });
  });
});

test("long article text is kept whole", () => {
  const body = { en: "word ".repeat(9000), ar: "كلمة ".repeat(9000) };
  const [item] = sanitizeItems("articles", [{ title: { en: "T" }, summary: { en: "S" }, date: "2026-02-03", body }]);
  expect((item.body as { en: string }).en.length).toBe(body.en.trim().length);
});
