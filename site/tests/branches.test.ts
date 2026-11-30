import { test, expect } from "vitest";
import { branches } from "@/content/branches";

test("exactly the four branch slugs", () => {
  expect(branches.map((b) => b.slug)).toEqual(["academy", "facilities", "corporate", "coaching"]);
});

test("every branch has non-empty ar and en copy with no invented numbers", () => {
  for (const b of branches) {
    for (const lang of ["ar", "en"] as const) {
      expect(b.title[lang].length).toBeGreaterThan(0);
      expect(b.summary[lang].length).toBeGreaterThan(0);
      expect(b.summary[lang]).not.toMatch(/\d|%|\$|EGP|جنيه/);
    }
  }
});

test("every proof item has bilingual text, a date and an Instagram source link", () => {
  for (const b of branches) {
    for (const p of b.proof) {
      expect(p.text.ar.length).toBeGreaterThan(0);
      expect(p.text.en.length).toBeGreaterThan(0);
      expect(p.date).toMatch(/^\d{4}-\d{2}$/);
      expect(p.source).toMatch(/^https:\/\/www\.instagram\.com\/(p|reel)\/[\w-]+\/$/);
    }
  }
  expect(branches.flatMap((b) => b.proof).length).toBeGreaterThanOrEqual(4);
});
