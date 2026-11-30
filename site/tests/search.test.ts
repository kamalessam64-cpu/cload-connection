import { expect, test } from "vitest";
import { search, type SearchEntry } from "@/lib/search";

const entries: SearchEntry[] = [
  { kind: "course", href: "/courses/a", title: "Advanced Program Design", summary: "Build a program from scratch", keywords: "تصميم البرامج" },
  { kind: "article", href: "/hub/b", title: "Volume and intensity", summary: "How program design balances load" },
  { kind: "event", href: "/events/c", title: "Strength workshop", summary: "Online", keywords: "القوة أونلاين" },
];

test("every word must match; title matches rank first", () => {
  expect(search(entries, "program design").map((e) => e.href)).toEqual(["/courses/a", "/hub/b"]);
  expect(search(entries, "program workshop")).toEqual([]);
});

test("ignores case, punctuation and Arabic letter forms", () => {
  expect(search(entries, "STRENGTH!")[0].href).toBe("/events/c");
  expect(search(entries, "اونلاين")[0].href).toBe("/events/c");
  expect(search(entries, "تصميم")[0].href).toBe("/courses/a");
});

test("an empty query finds nothing", () => {
  expect(search(entries, "   ")).toEqual([]);
});
