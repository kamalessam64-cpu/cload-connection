// @vitest-environment node
import { test, expect } from "vitest";
import { COLLECTIONS, defaultItems, sanitizeItems } from "@/lib/collections";
import { applyOverrides } from "@/lib/site-text";

test("every collection seeds from the current site content", () => {
  expect(defaultItems("branches").map((b) => b.id)).toEqual(["academy", "facilities", "corporate", "coaching"]);
  expect(defaultItems("team").map((t) => t.id)).toEqual(["kamal"]);
  expect(defaultItems("work").length).toBeGreaterThanOrEqual(5);
  expect(defaultItems("references").map((r) => r.id)).toEqual(["nasm", "nsca"]);
  expect(Object.keys(COLLECTIONS).sort()).toEqual(["articles", "branchPages", "branches", "events", "faq", "jobs", "links", "packages", "partners", "photos", "references", "science", "team", "testimonials", "work"]);
  expect(defaultItems("links")).toEqual([{ id: "instagram", platform: "instagram", label: "@peakperformers.co", url: "https://www.instagram.com/peakperformers.co/" }]);
});

test("sanitizing cleans every field type and drops items without their required fields", () => {
  const items = sanitizeItems("work", [
    {
      id: "w1",
      branch: "academy",
      text: { en: "  New workshop ", ar: "" },
      date: "2026-11",
      source: "javascript:alert(1)",
      image: "/api/media/12",
      imageAlt: { en: "Alt", ar: "بديل" },
      extra: "ignored",
    },
    { id: "w2", branch: "nope", text: { en: "Bad branch", ar: "" }, date: "2026-11" },
    { id: "w3", branch: "academy", text: { en: "", ar: "" }, date: "2026-11" },
    { id: "w4", branch: "academy", text: { en: "Bad date", ar: "" }, date: "November" },
  ]);
  expect(items).toHaveLength(1);
  expect(items[0]).toEqual({
    id: "w1",
    branch: "academy",
    text: { en: "New workshop", ar: "New workshop" },
    date: "2026-11",
    source: "",
    image: "/api/media/12",
    imageAlt: { en: "Alt", ar: "بديل" },
  });
});

test("ids are made safe and unique; list fields keep their lines", () => {
  const items = sanitizeItems("team", [
    { id: "Kamal Elazab!", name: { en: "Kamal", ar: "كمال" }, role: { en: "Coach", ar: "" }, bio: { en: "Bio", ar: "" }, photo: "/photos/kamal-portrait.webp", credentials: { en: "MSc\n\nEXOS ", ar: "ماجستير" } },
    { id: "kamal-elazab", name: { en: "Copy", ar: "" }, role: { en: "Coach", ar: "" }, bio: { en: "", ar: "" }, photo: "", credentials: { en: "", ar: "" } },
  ]);
  expect(items.map((i) => i.id)).toEqual(["kamal-elazab", "kamal-elazab-2"]);
  expect(items[0].credentials).toEqual({ en: ["MSc", "EXOS"], ar: ["ماجستير"] });
});

test("branch slugs must be web-safe and new branches are allowed", () => {
  const items = sanitizeItems("branches", [
    ...defaultItems("branches"),
    { id: "Youth Academy", title: { en: "Youth", ar: "الناشئين" }, summary: { en: "Kids", ar: "" }, status: "live" },
    { id: "x", title: { en: "", ar: "" }, summary: { en: "", ar: "" }, status: "live" },
  ]);
  expect(items.map((i) => i.id)).toEqual(["academy", "facilities", "corporate", "coaching", "youth-academy"]);
  expect(items[4].status).toBe("live");
});

test("site text overrides replace only the keys they name", () => {
  const base = { home: { heroTitle: "Old", cta: "Send" }, nav: { contact: "Contact" } };
  const merged = applyOverrides(base, [
    { key: "home.heroTitle", value: "New title" },
    { key: "nav.missing.deep", value: "ignored" },
    { key: "__proto__.polluted", value: "x" },
  ]);
  expect(merged).toEqual({ home: { heroTitle: "New title", cta: "Send" }, nav: { contact: "Contact" } });
  expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  expect(base.home.heroTitle).toBe("Old");
});

test("coaching packages start empty and keep price, discount and what is included", () => {
  expect(defaultItems("packages")).toEqual([]);
  const [p] = sanitizeItems("packages", [{ id: "monthly", title: { en: "Monthly", ar: "" }, open: true, featured: true, priceEgp: "1500", period: "month", discountPercent: "20", discountEnds: "2026-12-31", includes: { en: "Program\nNutrition", ar: "" } }]);
  expect(p).toMatchObject({ title: { en: "Monthly", ar: "Monthly" }, open: true, featured: true, priceEgp: "1500", period: "month", discountPercent: "20", discountEnds: "2026-12-31" });
  expect((p.includes as { en: string[] }).en).toEqual(["Program", "Nutrition"]);
  expect(sanitizeItems("packages", [{ id: "x", open: true }])).toEqual([]); // a package needs a name
});

test("coaching questions start with real answers, and payment and cancelling left for the owner", () => {
  const faq = defaultItems("faq") as unknown as { id: string; answer: { en: string; ar: string } }[];
  expect(faq.map((q) => q.id)).toEqual(["privacy", "no-gym", "payment", "cancel"]);
  expect(faq.filter((q) => q.answer.en && q.answer.ar).map((q) => q.id)).toEqual(["privacy", "no-gym"]);
});

test("testimonials and partner logos start empty, and an optional branch can be left empty", () => {
  expect(defaultItems("testimonials")).toEqual([]);
  expect(defaultItems("partners")).toEqual([]);
  const [t] = sanitizeItems("testimonials", [{ id: "t1", quote: { en: "Great coaching", ar: "" }, name: "Mona", branch: "", approved: true }], ["academy", "corporate"]);
  expect(t).toMatchObject({ name: "Mona", branch: "", approved: true });
  const [u] = sanitizeItems("testimonials", [{ id: "t2", quote: { en: "x", ar: "" }, name: "A", branch: "corporate" }], ["academy", "corporate"]);
  expect(u.branch).toBe("corporate");
});
