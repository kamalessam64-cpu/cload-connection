import { test, expect, type Page } from "@playwright/test";
import { adminCreds } from "./env";

test.describe.configure({ mode: "serial" });

const slug = "e2e-strength-basics";
const paidSlug = "e2e-paid-masterclass";
const student = { name: "Test Student", email: `student-${Date.now()}@example.com`, password: "student-pass-123" };

async function adminLogin(page: Page) {
  const { email, password } = adminCreds();
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Courses" })).toBeVisible();
}

async function createCourse(page: Page, opts: { slug: string; titleEn: string; free: boolean }) {
  await page.goto("/admin/courses/new");
  await page.getByLabel("Title (English)").fill(opts.titleEn);
  await page.getByLabel("العنوان (عربي)").fill(`${opts.titleEn} (ar)`);
  await page.getByLabel("Summary (English)").fill("A course created by the end-to-end test.");
  await page.getByLabel("Slug (web address)").fill(opts.slug);
  if (opts.free) await page.getByLabel("Free course").check();
  await page.getByRole("button", { name: "Create course" }).click();
  await expect(page).toHaveURL(/\/admin\/courses\/\d+$/);
}

async function openAddLesson(page: Page) {
  const details = page.locator("[data-add-lesson]").first();
  await details.evaluate((d) => { (d as HTMLDetailsElement).open = true; });
  return details.locator("form");
}

test("admin area is closed to visitors and rejects wrong passwords", async ({ page, request }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login$/);
  await page.getByLabel("Email").fill("nobody@example.com");
  await page.getByLabel("Password").fill("wrong-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.locator("p[role=alert]")).toContainText("not correct");
  const res = await request.put("/api/admin/upload?kind=video", { data: Buffer.from("x"), headers: { "content-type": "video/mp4", "x-filename": "a.mp4" } });
  expect(res.status()).toBe(403);
});

test("admin builds a free course with an article, an uploaded video and a file, then publishes it", async ({ page }) => {
  await adminLogin(page);
  await createCourse(page, { slug, titleEn: "E2E Strength Basics", free: true });

  await page.locator("[data-add-module] input[name=titleEn]").fill("Foundations");
  await page.getByRole("button", { name: "Add module" }).click();
  await expect(page.locator("[data-admin-module]")).toHaveCount(1);

  // article
  let form = await openAddLesson(page);
  await form.locator("select[name=type]").selectOption("article");
  await form.locator("input[name=titleEn]").fill("Read first");
  await form.locator("textarea[name=bodyEn]").fill("# Welcome\n\nStrength is a skill.\n\n<script>alert(1)</script>");
  await form.getByRole("button", { name: "Add lesson" }).click();
  await expect(page.locator("[data-admin-lesson]")).toHaveCount(1);

  // uploaded video
  form = await openAddLesson(page);
  await form.locator("select[name=type]").selectOption("video");
  await form.locator("input[name=titleEn]").fill("Squat video");
  await form.locator("input[type=file]").setInputFiles({ name: "squat.mp4", mimeType: "video/mp4", buffer: Buffer.alloc(20000, 7) });
  await expect(form.locator("[data-uploaded]")).toContainText("squat.mp4");
  await form.getByRole("button", { name: "Add lesson" }).click();
  await expect(page.locator("[data-admin-lesson]")).toHaveCount(2);

  // downloadable file
  form = await openAddLesson(page);
  await form.locator("select[name=type]").selectOption("file");
  await form.locator("input[name=titleEn]").fill("Workbook");
  await form.locator("input[type=file]").setInputFiles({ name: "workbook.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4 test") });
  await expect(form.locator("[data-uploaded]")).toContainText("workbook.pdf");
  await form.getByRole("button", { name: "Add lesson" }).click();
  await expect(page.locator("[data-admin-lesson]")).toHaveCount(3);

  // external video link, free preview
  form = await openAddLesson(page);
  await form.locator("select[name=type]").selectOption("video");
  await form.locator("input[name=titleEn]").fill("Guest talk");
  await form.locator("input[name=videoUrl]").fill("https://youtu.be/dQw4w9WgXcQ");
  await form.locator("input[name=freePreview]").check();
  await form.getByRole("button", { name: "Add lesson" }).click();
  await expect(page.locator("[data-admin-lesson]")).toHaveCount(4);

  await page.locator("[data-publish]").click();
  await expect(page.locator("[data-published=true]")).toBeVisible();
});

test("published course shows in the catalog, searchable and filterable", async ({ page }) => {
  // other test files may publish courses too, so check membership rather than exact totals
  await page.goto("/en/courses");
  await expect(page.locator(`[data-course=${slug}]`)).toBeVisible();
  const all = await page.locator("[data-course]").count();
  expect(all).toBeGreaterThanOrEqual(4);
  await page.getByPlaceholder("Search courses, topics or formats").fill("strength basics");
  await expect(page.locator("[data-course]")).toHaveCount(1);
  await expect(page.locator(`[data-course=${slug}]`)).toBeVisible();
  await page.getByPlaceholder("Search courses, topics or formats").fill("zzzz-nothing");
  await expect(page.locator("[data-empty]")).toBeVisible();
  await page.getByPlaceholder("Search courses, topics or formats").fill("");
  await page.getByRole("button", { name: "Free", exact: true }).click();
  await expect(page.locator("[data-course][data-free=false]")).toHaveCount(0);
  await expect(page.locator(`[data-course=${slug}]`)).toBeVisible();
  await page.getByRole("button", { name: "Free", exact: true }).click();
  await expect(page.locator("[data-course]")).toHaveCount(all);
});

test("student signs up, learns, completes lessons and sees progress; media rules hold", async ({ page, request, browser }) => {
  await page.goto(`/en/courses/${slug}`);
  await page.getByRole("tab", { name: "Outline" }).click();
  await expect(page.locator("[data-lesson]")).toHaveCount(4);
  await page.getByRole("link", { name: "Sign in to start" }).click();
  await page.getByRole("tab", { name: "Create account" }).click();
  await page.getByLabel("Name").fill(student.name);
  await page.getByLabel("Email").fill(student.email);
  await page.getByLabel("Password").fill(student.password);
  await page.getByLabel("Phone number").fill("+20 100 123 4567");
  await page.getByLabel("Job title").fill("Coach");
  await page.locator("[data-consent]").check();
  await page.getByRole("button", { name: "Create account" }).last().click();
  await expect(page).toHaveURL(new RegExp(`/en/learn/${slug}`));

  // article lesson renders sanitized markdown
  await expect(page.locator("[data-article] h1")).toHaveText("Welcome");
  expect(await page.locator("[data-article]").innerHTML()).not.toContain("<script");
  await page.getByRole("button", { name: "Mark as complete" }).click();
  await expect(page.getByRole("button", { name: "Completed" })).toBeVisible();
  await expect(page.getByRole("progressbar", { name: "Progress" })).toHaveAttribute("aria-valuenow", "25");

  // uploaded video lesson streams with range support
  await page.getByRole("link", { name: /Squat video/ }).click();
  const src = await page.locator("video[data-video]").getAttribute("src");
  expect(src).toMatch(/^\/api\/media\/\d+$/);
  const ranged = await page.request.get(src!, { headers: { range: "bytes=0-99" } });
  expect(ranged.status()).toBe(206);
  expect(ranged.headers()["content-range"]).toBe("bytes 0-99/20000");
  expect((await ranged.body()).length).toBe(100);
  // a visitor without a session cannot fetch the same file
  expect((await request.get(src!)).status()).toBe(403);

  // file lesson offers a download
  await page.getByRole("link", { name: /Workbook/ }).click();
  const fileHref = await page.locator("[data-file]").getAttribute("href");
  const file = await page.request.get(fileHref!);
  expect(file.status()).toBe(200);
  expect(file.headers()["content-disposition"]).toContain("attachment");

  // external link becomes an embed and is a free preview for visitors
  await page.getByRole("link", { name: /Guest talk/ }).click();
  await expect(page.getByRole("heading", { name: "Guest talk" })).toBeVisible();
  const lessonUrl = page.url();
  const anon = await browser.newContext();
  const anonPage = await anon.newPage();
  await anonPage.goto(lessonUrl, { waitUntil: "domcontentloaded" });
  const anonPlay = anonPage.locator("[data-clip-play]");
  await expect(async () => {
    if (await anonPlay.count()) await anonPlay.click();
    await expect(anonPage.locator("iframe[data-embed]")).toHaveCount(1, { timeout: 2000 });
  }).toPass();
  await expect(anonPage.locator("iframe[data-embed]")).toHaveAttribute("src", /youtube-nocookie\.com\/embed\/dQw4w9WgXcQ/);
  await anonPage.goto(`/en/learn/${slug}`);
  await expect(anonPage).toHaveURL(/\/en\/account\?next=/);
  await anon.close();

  // account page lists the course with progress
  await page.goto("/en/account");
  await expect(page.locator(`[data-mycourse=${slug}]`)).toContainText("1/4");
});

test("paid course stays locked until the admin grants access", async ({ page, browser }) => {
  const admin = await (await browser.newContext()).newPage();
  await adminLogin(admin);
  await createCourse(admin, { slug: paidSlug, titleEn: "E2E Paid Masterclass", free: false });
  await admin.locator("[data-add-module] input[name=titleEn]").fill("Module");
  await admin.getByRole("button", { name: "Add module" }).click();
  const form = await openAddLesson(admin);
  await form.locator("select[name=type]").selectOption("article");
  await form.locator("input[name=titleEn]").fill("Paid lesson");
  await form.locator("textarea[name=bodyEn]").fill("Secret content");
  await form.getByRole("button", { name: "Add lesson" }).click();
  await expect(admin.locator("[data-admin-lesson]")).toHaveCount(1);
  await admin.locator("[data-publish]").click();
  await expect(admin.locator("[data-published=true]")).toBeVisible();

  // the student signs in and sees the lock
  await page.goto("/en/account");
  await page.getByLabel("Email").fill(student.email);
  await page.getByLabel("Password").fill(student.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "My courses" })).toBeVisible();
  await page.goto(`/en/learn/${paidSlug}`);
  await expect(page.locator("[data-locked]")).toBeVisible();
  await expect(page.getByText("Secret content")).toHaveCount(0);

  // the student asks for a seat from the course page and sees it is pending
  await page.goto(`/en/courses/${paidSlug}`);
  await page.locator("[data-enroll] textarea[name=note]").fill("I paid by InstaPay today");
  await page.locator("[data-request-seat]").click();
  await expect(page.locator("[data-seat=pending]")).toBeVisible();
  await page.reload();
  await expect(page.locator("[data-seat=pending]")).toBeVisible();

  // the admin sees the request with its note and approves it
  await admin.goto("/admin");
  await expect(admin.locator("[data-nav-requests]")).toContainText("1");
  await admin.goto("/admin/requests");
  const req = admin.locator("[data-request]", { hasText: "E2E Paid Masterclass" });
  await expect(req).toContainText("I paid by InstaPay today");
  await req.locator("[data-approve]").click();
  await expect(req).toContainText("approved");

  // the course is now open for the student
  await page.goto(`/en/courses/${paidSlug}`);
  await expect(page.locator("[data-enroll]")).toContainText("Start learning");
  await page.goto(`/en/learn/${paidSlug}`);
  await expect(page.getByText("Secret content")).toBeVisible();
});

test("contact form messages land in the admin inbox", async ({ page, browser }) => {
  await page.goto("/en/contact?branch=academy");
  await page.getByLabel("Name").fill("Inbox Tester");
  await page.getByLabel("Email").fill("inbox@example.com");
  await page.getByLabel("Message").fill("Is there a weekend group for the series?");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByRole("status")).toContainText("We received your inquiry");

  const admin = await (await browser.newContext()).newPage();
  await adminLogin(admin);
  await admin.goto("/admin/inbox");
  const msg = admin.locator("[data-inquiry]", { hasText: "Inbox Tester" });
  await expect(msg).toContainText("weekend group");
  await msg.getByRole("button", { name: "Mark done" }).click();
  await expect(msg).toContainText("Done");
});

test("the Arabic catalog uses Arabic copy and the Hero style search", async ({ page }) => {
  await page.goto("/ar/courses");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByPlaceholder("ابحث عن كورس أو موضوع أو شكل الدراسة")).toBeVisible();
  expect(await page.locator("[data-course]").count()).toBeGreaterThanOrEqual(5);
});
