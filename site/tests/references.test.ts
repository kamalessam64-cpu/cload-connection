import { test, expect } from "vitest";
import { referenceOrgs } from "@/content/references";

test("NASM and NSCA are listed with full names and https links", () => {
  expect(referenceOrgs.map((o) => o.id)).toEqual(["nasm", "nsca"]);
  for (const o of referenceOrgs) {
    expect(o.name.en.length).toBeGreaterThan(10);
    expect(o.name.ar.length).toBeGreaterThan(5);
    expect(o.url).toMatch(/^https:\/\/www\.(nasm|nsca)\.(org|com)\/?$/);
  }
});
