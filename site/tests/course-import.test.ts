// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { sanitizePlan, splitCourse } from "@/lib/course-import";

const root = (html: string) => new DOMParser().parseFromString(html, "text/html").body;

describe("splitCourse", () => {
  it("uses two heading levels as modules and lessons", () => {
    const p = splitCourse(
      root(`<h1>Bridge PT Course</h1><p>Welcome.</p>
        <h1>Week 1: Foundations</h1><p>Intro to week 1.</p>
        <h2>Lesson 1: Screening</h2><p>Screen text <strong>bold</strong>.</p><h3>Detail</h3><p>Deep.</p>
        <h2>Lesson 2: Breathing</h2><ul><li>One</li><li>Two</li></ul>
        <h1>Week 2: Strength</h1><h2>Squat</h2><table><tr><th>Sets</th><th>Reps</th></tr><tr><td>3</td><td>5</td></tr></table>`),
      "Bridge",
    );
    expect(p.method).toBe("headings");
    expect(p.modules.map((m) => m.title)).toEqual(["Week 1: Foundations", "Week 2: Strength"]);
    expect(p.modules[0].lessons.map((l) => l.title)).toEqual(["Introduction", "Lesson 1: Screening", "Lesson 2: Breathing"]);
    expect(p.modules[0].lessons[1].body).toContain("**bold**");
    expect(p.modules[0].lessons[1].body).toContain("### Detail");
    expect(p.modules[0].lessons[2].body).toBe("- One\n- Two");
    expect(p.modules[1].lessons[0].body).toContain("| Sets | Reps |");
  });

  it("drops a single document title and treats one level as lessons", () => {
    const p = splitCourse(root("<h1>My course</h1><h2>A</h2><p>a</p><h2>B</h2><p>b</p>"), "My course");
    expect(p.modules).toHaveLength(1);
    expect(p.modules[0].lessons.map((l) => l.title)).toEqual(["A", "B"]);
  });

  it("finds Week and Phase titles in plain paragraphs", () => {
    const p = splitCourse(root("<p>Phase 1: Assess</p><p>Text one.</p><p>Week 1</p><p>Text two.</p><p>Phase 2: Build</p><p>Week 2</p><p>Text three.</p>"));
    expect(p.method).toBe("titles");
    expect(p.modules.map((m) => m.title)).toEqual(["Phase 1: Assess", "Phase 2: Build"]);
    expect(p.modules[0].lessons.map((l) => l.title)).toEqual(["Introduction", "Week 1"]);
  });

  it("understands Arabic titles", () => {
    const p = splitCourse(root("<p>الوحدة الأولى</p><p>الدرس الأول</p><p>نص الدرس.</p><p>الدرس الثاني</p><p>نص آخر.</p>"));
    expect(p.language).toBe("ar");
    expect(p.modules[0].title).toBe("الوحدة الأولى");
    expect(p.modules[0].lessons.map((l) => l.title)).toEqual(["الدرس الأول", "الدرس الثاني"]);
  });

  it("cuts text with no titles by length", () => {
    const para = "<p>" + "word ".repeat(300) + "</p>";
    const p = splitCourse(root(para.repeat(5)), "Notes", 700);
    expect(p.method).toBe("length");
    expect(p.modules[0].lessons.length).toBe(2);
    expect(p.modules[0].lessons[0].title).toBe("Part 1");
  });

  it("counts pictures without importing them", () => {
    const p = splitCourse(root('<h2>A</h2><p>x <img src="data:image/png;base64,AAA"></p><h2>B</h2><p>y</p>'));
    expect(p.images).toBe(1);
    expect(p.modules[0].lessons[0].body).not.toContain("data:");
  });

  it("splits a very long lesson", () => {
    const p = splitCourse(root("<h2>Long</h2>" + ("<p>" + "w ".repeat(400) + "</p>").repeat(10) + "<h2>Short</h2><p>s</p>"), "C", 700);
    const titles = p.modules[0].lessons.map((l) => l.title);
    expect(titles[0]).toBe("Long (part 1)");
    expect(titles.at(-1)).toBe("Short");
  });
});

describe("sanitizePlan", () => {
  it("accepts a good plan and rejects bad ones", () => {
    expect(sanitizePlan([{ title: " M ", lessons: [{ title: "L", body: "b" }] }])).toEqual([{ title: "M", lessons: [{ title: "L", body: "b", words: 1 }] }]);
    expect(sanitizePlan([])).toBeNull();
    expect(sanitizePlan("x")).toBeNull();
    expect(sanitizePlan([{ title: "", lessons: [] }])).toBeNull();
    expect(sanitizePlan([{ title: "M", lessons: [{ title: "" }] }])).toBeNull();
    expect(sanitizePlan(Array.from({ length: 61 }, () => ({ title: "M", lessons: [{ title: "L" }] })))).toBeNull();
  });
});
