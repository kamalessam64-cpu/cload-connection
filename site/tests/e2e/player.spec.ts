import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test, expect, type Page } from "@playwright/test";
import { adminCreds } from "./env";

test.describe.configure({ mode: "serial" });

const slug = "e2e-player-course";
const student = { name: "Player Student", email: `player-${Date.now()}@example.com`, password: "student-pass-123" };
const clip = readFileSync(join(__dirname, "fixtures", "ten-seconds.mp4"));

async function adminLogin(page: Page) {
  const { email, password } = adminCreds();
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Courses" })).toBeVisible();
}

async function openAddLesson(page: Page) {
  const details = page.locator("[data-add-lesson]").first();
  await details.evaluate((d) => { (d as HTMLDetailsElement).open = true; });
  return details.locator("form");
}

/** waits until the browser knows the video's length, then jumps to a time */
async function seek(page: Page, seconds: number) {
  const video = page.locator("video[data-video]");
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.readyState)).toBeGreaterThanOrEqual(1);
  await video.evaluate((v: HTMLVideoElement, s) => { v.currentTime = s; }, seconds);
}

test("admin builds a course with a module description, a real video and an optional reading", async ({ page }) => {
  await adminLogin(page);
  await page.goto("/admin/courses/new");
  await page.getByLabel("Title (English)").fill("E2E Player Course");
  await page.getByLabel("العنوان (عربي)").fill("كورس المشغل");
  await page.getByLabel("Summary (English)").fill("A course for the video player test.");
  await page.getByLabel("Slug (web address)").fill(slug);
  await page.getByLabel("Free course").check();
  await page.getByRole("button", { name: "Create course" }).click();
  await expect(page).toHaveURL(/\/admin\/courses\/\d+$/);

  await page.locator("[data-add-module] input[name=titleEn]").fill("Foundations");
  await page.getByRole("button", { name: "Add module" }).click();
  const mod = page.locator("[data-admin-module]").first();
  await mod.locator("textarea[name=descriptionEn]").fill("How force builds strength.");
  await mod.getByRole("button", { name: "Save module" }).click();
  await expect(mod.locator("textarea[name=descriptionEn]")).toHaveValue("How force builds strength.");

  let form = await openAddLesson(page);
  await form.locator("select[name=type]").selectOption("video");
  await form.locator("input[name=titleEn]").fill("Force basics");
  await form.locator("input[type=file]").setInputFiles({ name: "force.mp4", mimeType: "video/mp4", buffer: clip });
  await expect(form.locator("[data-uploaded]")).toContainText("force.mp4");
  // the length is read from the file itself
  await expect(form.locator("[data-video-length]")).toContainText("0:10");
  await form.getByRole("button", { name: "Add lesson" }).click();
  await expect(page.locator("[data-admin-lesson]")).toHaveCount(1);

  form = await openAddLesson(page);
  await form.locator("select[name=type]").selectOption("article");
  await form.locator("input[name=titleEn]").fill("Extra reading");
  await form.locator("textarea[name=bodyEn]").fill("Some extra notes.");
  await form.locator("input[name=required]").uncheck();
  await form.getByRole("button", { name: "Add lesson" }).click();
  await expect(page.locator("[data-admin-lesson]")).toHaveCount(2);

  await page.locator("[data-publish]").click();
  await expect(page.locator("[data-published=true]")).toBeVisible();
});

test("the course page opens on the outline: module text, lesson type, length and required tag", async ({ page }) => {
  await page.goto(`/en/courses/${slug}`);
  const outline = page.locator("[data-outline]");
  await expect(outline).toBeVisible();
  await expect(outline).toContainText("How force builds strength.");
  const video = outline.locator("[data-lesson]").first();
  await expect(video).toContainText("Video 0:10");
  await expect(video).toContainText("Required");
  await expect(outline.locator("[data-lesson]").last()).toContainText("Optional");
});

test("a student watches the video: it completes at 90%, resumes, and offers the next lesson", async ({ page }) => {
  await page.goto(`/en/account?next=${encodeURIComponent(`/en/learn/${slug}`)}`);
  await page.getByRole("tab", { name: "Create account" }).click();
  await page.getByLabel("Name").fill(student.name);
  await page.getByLabel("Email").fill(student.email);
  await page.getByLabel("Password").fill(student.password);
  await page.getByLabel("Phone number").fill("+20 100 123 4567");
  await page.getByLabel("Job title").fill("Coach");
  await page.locator("[data-consent]").check();
  await page.getByRole("button", { name: "Create account" }).last().click();
  await expect(page).toHaveURL(new RegExp(`/en/learn/${slug}`));

  // the video lesson has no manual button; the sidebar shows the outline
  await expect(page.getByRole("heading", { name: "Force basics" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Mark as complete" })).toHaveCount(0);
  await expect(page.locator("[data-outline-sidebar]")).toContainText("Course outline");
  const lessonId = await page.locator("[data-lesson-view]").getAttribute("data-lesson-view");

  // playing past 90% completes the lesson and the course
  await seek(page, 9.3);
  // the save goes to the server; a busy machine can take longer than the default wait
  await expect(page.locator("[data-watch-state=done]")).toBeVisible({ timeout: 15000 });
  await expect(page.locator(`[data-outline-sidebar] [data-lesson="${lessonId}"]`)).toHaveAttribute("data-step", "done");
  await expect(page.locator("[data-course-complete]")).toBeVisible();
  // completing at 90% must not swap the lesson while the last part is still playing
  await expect(page.getByRole("heading", { name: "Force basics" })).toBeVisible();

  // coming back offers to resume where it stopped, or start over
  await page.goto(`/en/learn/${slug}?lesson=${lessonId}`);
  await expect(page.locator("[data-resume-play]")).toContainText("Resume from 0:09");
  await page.locator("[data-start-over]").click();
  await expect(page.locator("[data-resume]")).toHaveCount(0);

  // the speed choice is offered and remembered
  await page.locator("[data-speed='1.5']").click();
  expect(await page.locator("video[data-video]").evaluate((v: HTMLVideoElement) => v.playbackRate)).toBe(1.5);

  // at the end, the next lesson is offered
  await page.locator("video[data-video]").evaluate(async (v: HTMLVideoElement) => {
    v.muted = true;
    v.currentTime = 9.8;
    await v.play();
  });
  await expect(page.locator("[data-up-next]")).toContainText("Extra reading");
  await page.locator("[data-play-next]").click();
  await expect(page.getByRole("heading", { name: "Extra reading" })).toBeVisible();
  await expect(page.locator("[data-article]")).toContainText("Some extra notes.");
});

test("My courses lists the finished course under the year it was completed", async ({ page }) => {
  await page.goto("/en/account");
  await page.getByLabel("Email").fill(student.email);
  await page.getByLabel("Password").fill(student.password);
  await page.getByRole("button", { name: "Sign in" }).last().click();
  const card = page.locator(`[data-mycourse=${slug}]`);
  await expect(card).toHaveAttribute("data-mycourse-status", "completed");
  await expect(card).toContainText("Complete");
  await expect(page.locator(`[data-mycourses-group=completed-${new Date().getFullYear()}]`)).toContainText("Completed in");
});

test("a recorded YouTube lesson shows only its own part in Peak's player", async ({ page }) => {
  await page.goto("/en/account");
  await page.getByLabel("Email").fill(student.email);
  await page.getByLabel("Password").fill(student.password);
  await page.getByRole("button", { name: "Sign in" }).last().click();
  await expect(page.locator("[data-mycourse]").first()).toBeVisible();
  await page.goto("/en/learn/advanced-program-design");
  await expect(page.getByRole("heading", { name: "Why training programs fail" })).toBeVisible();
  // the timeline is this part's length, not the whole recording
  await expect(page.locator("[data-youtube-clip] [data-clip-time]")).toHaveText("0:00 / 2:57");
  // the page itself holds no video id; it arrives when play is pressed
  expect(await page.content()).not.toContain("7m4LZr5iZy4");
  await expect(page.locator("[data-youtube-clip] iframe")).toHaveCount(0);
  const playButton = page.locator("[data-clip-play]");
  await expect(async () => {
    if (await playButton.count()) await playButton.click();
    await expect(page.locator("[data-youtube-clip] iframe[data-embed]")).toHaveCount(1, { timeout: 2000 });
  }).toPass();
  const src = await page.locator("[data-youtube-clip] iframe[data-embed]").getAttribute("src");
  expect(src).toContain("youtube-nocookie.com/embed/7m4LZr5iZy4");
  expect(src).toContain("controls=0");
  expect(src).toContain("end=177");
  // nothing of YouTube's own player can be clicked; the lesson completes itself at 90%
  await expect(page.locator("[data-youtube-clip] iframe")).toHaveClass(/pointer-events-none/);
  await expect(page.locator("[data-clip-cover]")).toBeVisible();
  await expect(page.getByRole("button", { name: "Mark as complete" })).toHaveCount(0);
  await expect(page.locator("[data-watch-state=open]")).toContainText("90%");
});
