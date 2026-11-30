// @vitest-environment node
import { test, expect } from "vitest";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.PEAK_DB_URL = "file:" + join(mkdtempSync(join(tmpdir(), "peak-cms-")), "test.db").replace(/\\/g, "/");
const repo = await import("@/lib/repo");
const content = await import("@/lib/content");

test("lists show the starting content until the admin saves, then the saved version", async () => {
  expect((await content.getTeam()).map((t) => t.id)).toEqual(["kamal"]);
  await repo.saveCollectionJson("team", [
    ...(await content.getTeam()),
    { id: "sara", name: { en: "Sara Ali", ar: "سارة علي" }, role: { en: "Nutrition coach", ar: "" }, bio: { en: "", ar: "" }, photo: "", credentials: { en: "", ar: "" } },
  ]);
  expect((await content.getTeam()).map((t) => t.name.en)).toEqual(["Kamal El-Azab", "Sara Ali"]);
  await repo.resetCollection("team");
  expect((await content.getTeam()).map((t) => t.id)).toEqual(["kamal"]);
});

test("work items attach to their branch, and a removed branch drops its work", async () => {
  const branches = await content.getBranches();
  expect(branches.find((b) => b.slug === "facilities")?.proof.length).toBeGreaterThan(0);
  await repo.saveCollectionJson("branches", (await content.getItems("branches")).filter((b) => b.id !== "facilities"));
  expect((await content.getBranches()).map((b) => b.slug)).not.toContain("facilities");
  expect((await content.getWork()).some((w) => w.branch === "facilities")).toBe(false);
  await repo.resetCollection("branches");
});

test("site text overrides are stored per language and removed when emptied", async () => {
  await repo.setSiteText("en", "home.heroTitle", "Train with a system.");
  await repo.setSiteText("ar", "home.heroTitle", "تدرّب بنظام.");
  expect(await repo.listSiteText("en")).toEqual([{ key: "home.heroTitle", value: "Train with a system." }]);
  await repo.setSiteText("en", "home.heroTitle", "Again.");
  expect(await repo.listSiteText("en")).toEqual([{ key: "home.heroTitle", value: "Again." }]);
  await repo.setSiteText("en", "home.heroTitle", "  ");
  expect(await repo.listSiteText("en")).toEqual([]);
  expect((await repo.listSiteText("ar")).length).toBe(1);
});

test("unpublished science drafts stay hidden on the live site", async () => {
  await repo.saveCollectionJson("science", [
    { id: "a", principle: { en: "Overload", ar: "" }, mechanism: { en: "Adaptation needs a growing stimulus.", ar: "" }, citation: "Author, 2020", url: "" },
    { id: "b", principle: { en: "Draft", ar: "" }, mechanism: { en: "No source yet.", ar: "" }, citation: "", url: "" },
  ]);
  expect((await content.getScience(true)).map((s) => s.id)).toEqual(["a"]);
  expect((await content.getScience(false)).map((s) => s.id)).toEqual(["a", "b"]);
});
