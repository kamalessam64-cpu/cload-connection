// @vitest-environment node
import { test, expect } from "vitest";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.PEAK_DB_URL = "file:" + join(mkdtempSync(join(tmpdir(), "peak-seed-")), "test.db").replace(/\\/g, "/");
const { db } = await import("@/lib/db");
const { ensureBooted } = await import("@/lib/boot");
const { seedIfEmpty } = await import("@/lib/seed");

const courses = async () => (await (await db()).execute("SELECT slug, published FROM courses ORDER BY id")).rows.map((r) => `${r.slug}:${r.published}`);

test("the three real courses are added once, all published", async () => {
  await ensureBooted();
  expect(await courses()).toEqual(["performance-training-series:1", "advanced-program-design:1", "science-behind-strength:1"]);
});

test("a first run that stopped halfway is completed on the next start", async () => {
  const d = await db();
  // simulate a process that stopped after the first course
  await d.execute("DELETE FROM app_meta");
  await d.execute("DELETE FROM courses WHERE slug != 'performance-training-series'");
  await seedIfEmpty();
  expect(await courses()).toEqual(["performance-training-series:1", "advanced-program-design:1", "science-behind-strength:1"]);
});

test("after the first run, a course the admin deletes is not added back", async () => {
  const d = await db();
  await d.execute("DELETE FROM courses WHERE slug = 'advanced-program-design'");
  await seedIfEmpty();
  expect(await courses()).toEqual(["performance-training-series:1", "science-behind-strength:1"]);
});

test("two starts at the same moment do not fail or duplicate", async () => {
  const d = await db();
  await d.execute("DELETE FROM app_meta");
  await d.execute("DELETE FROM courses");
  await Promise.all([seedIfEmpty(), seedIfEmpty()]);
  expect(await courses()).toEqual(["performance-training-series:1", "advanced-program-design:1", "science-behind-strength:1"]);
});
