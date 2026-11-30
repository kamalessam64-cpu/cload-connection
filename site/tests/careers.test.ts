// @vitest-environment node
import { test, expect, describe } from "vitest";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkApplication } from "@/lib/applications";
import { sanitizeItems } from "@/lib/collections";

process.env.PEAK_DB_URL = "file:" + join(mkdtempSync(join(tmpdir(), "peak-careers-")), "test.db").replace(/\\/g, "/");
const repo = await import("@/lib/repo");

const good = { name: "Sara Ali", email: "Sara@Example.com", phone: "+20 100 123 4567", currentRole: "Football coach", city: "Cairo", experienceYears: "4", link: "linkedin.com/in/sara", consent: "on" };
const form = (o: Record<string, string>) => (k: string) => o[k];

describe("application form", () => {
  test("cleans a good application", () => {
    const r = checkApplication(form(good));
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.data).toMatchObject({ email: "sara@example.com", phone: "+201001234567", experienceYears: 4, link: "https://linkedin.com/in/sara" });
  });

  test("lists every field to fix", () => {
    const r = checkApplication(form({ name: "S", email: "nope", phone: "12", currentRole: "", city: "", experienceYears: "-1", link: "javascript:alert(1)" }));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.sort()).toEqual(["city", "consent", "currentRole", "email", "experienceYears", "link", "name", "phone"].sort());
  });
});

test("roles are cleaned like other content and new ones start closed", () => {
  const [role] = sanitizeItems("jobs", [{ id: "new-1", title: { en: "Strength coach" }, summary: { en: "Coach athletes" }, type: "weird", closes: "2026-12-31" }]);
  expect(role).toMatchObject({ id: "strength-coach", open: false, type: "full-time", closes: "2026-12-31" });
});

test("applications are stored, change status and can be deleted with their CV record", async () => {
  const media = await repo.createMedia({ kind: "cv", originalName: "CV - Sara.pdf", mime: "application/pdf", size: 10, storageKey: "00000000-0000-0000-0000-000000000000.pdf", createdBy: null });
  const a = await repo.createApplication({
    jobId: "", jobTitle: "", name: "Sara Ali", email: "sara@example.com", phone: "+201001234567", currentRole: "Coach", city: "Cairo",
    experienceYears: 4, link: "", certifications: "", message: "", cvMediaId: media.id, locale: "ar",
  });
  expect(a.status).toBe("new");
  expect(await repo.countNewApplications()).toBe(1);
  await repo.setApplicationStatus(a.id, "shortlisted");
  expect((await repo.listApplications())[0].status).toBe("shortlisted");
  const { storageKey } = await repo.deleteApplication(a.id);
  expect(storageKey).toBe("00000000-0000-0000-0000-000000000000.pdf");
  expect(await repo.listApplications()).toEqual([]);
  expect(await repo.getMedia(media.id)).toBeUndefined();
});

test("sign-ups keep phone, job title and the news choice", async () => {
  const u = await repo.createUser({ email: "n@e.com", name: "N", passwordHash: "x", role: "student", phone: "+201001234567", jobTitle: "Coach", newsOk: true });
  expect(u).toMatchObject({ phone: "+201001234567", jobTitle: "Coach", newsOk: true });
});

test("visit statistics count visitors once per day", async () => {
  const day = new Date().toISOString().slice(0, 10);
  await repo.recordView({ day, path: "/en", referrer: "instagram.com", visitor: "v1", device: "phone", locale: "en" });
  await repo.recordView({ day, path: "/en/hub", referrer: "", visitor: "v1", device: "phone", locale: "en" });
  await repo.recordView({ day, path: "/ar", referrer: "", visitor: "v2", device: "desktop", locale: "ar" });
  const s = await repo.siteStats(day);
  expect(s.views).toBe(3);
  expect(s.visitors).toBe(2);
  expect(s.referrers).toEqual([{ host: "instagram.com", views: 1 }]);
  expect(s.devices.find((d) => d.device === "phone")?.views).toBe(2);
  expect(s.signups).toBe(1);
});
