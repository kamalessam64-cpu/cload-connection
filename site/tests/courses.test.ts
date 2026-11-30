import { test, expect } from "vitest";
import { courses, getCourse } from "@/content/courses";

test("catalog has the series and two workshops from Peak's own posts", () => {
  expect(courses.map((c) => c.slug)).toEqual(["performance-training-series", "advanced-program-design", "science-behind-strength"]);
});

test("every course has bilingual copy, modules with matching ar/en item counts and an Instagram source", () => {
  for (const c of courses) {
    expect(c.title.ar && c.title.en && c.summary.ar && c.summary.en && c.audience.ar && c.audience.en).toBeTruthy();
    expect(c.modules.length).toBeGreaterThan(0);
    for (const m of c.modules) {
      expect(m.title.ar && m.title.en).toBeTruthy();
      expect(m.items.ar.length).toBe(m.items.en.length);
      expect(m.items.en.length).toBeGreaterThan(0);
    }
    expect(c.source).toMatch(/^https:\/\/www\.instagram\.com\/(p|reel)\/[\w-]+\/$/);
    expect(c.format.length).toBeGreaterThan(0);
  }
});

test("only the verified price is shown and free courses carry no price", () => {
  expect(getCourse("performance-training-series")?.priceEgp).toBe(3600);
  for (const c of courses) if (c.free) expect(c.priceEgp).toBeUndefined();
});

test("getCourse returns undefined for unknown slugs", () => {
  expect(getCourse("nope")).toBeUndefined();
});
