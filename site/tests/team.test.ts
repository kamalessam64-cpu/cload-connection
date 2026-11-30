import { test, expect } from "vitest";
import { existsSync } from "node:fs";
import { team } from "@/content/team";
import { branches } from "@/content/branches";

test("each coach has bilingual name, role, matching credential counts and an existing portrait", () => {
  expect(team.map((c) => c.id)).toEqual(["kamal"]);
  for (const c of team) {
    expect(c.name.ar && c.name.en && c.role.ar && c.role.en && c.bio.ar && c.bio.en).toBeTruthy();
    expect(c.credentials.ar.length).toBeGreaterThan(0);
    expect(c.credentials.ar.length).toBe(c.credentials.en.length);
    expect(existsSync(`public${c.photo}`)).toBe(true);
  }
});

test("every proof image exists on disk", () => {
  for (const p of branches.flatMap((b) => b.proof)) {
    if (p.image) expect(existsSync(`public${p.image}`)).toBe(true);
  }
});
