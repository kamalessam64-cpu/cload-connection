import { test, expect, type Page } from "@playwright/test";
import { adminCreds } from "./env";

test.describe.configure({ mode: "serial" });

const stamp = Date.now();
const roleTitle = `Strength Coach ${stamp}`;
const roleId = `strength-coach-${stamp}`;

async function adminLogin(page: Page) {
  const { email, password } = adminCreds();
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Courses" })).toBeVisible();
}

// a tiny but real PDF: the server checks the first bytes, not the file name
const pdf = Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n");

test("sign-up asks for phone, job title and privacy consent, and the admin sees them", async ({ page, browser }) => {
  await page.goto("/en/account");
  await page.getByRole("tab", { name: "Create account" }).click();
  await page.getByLabel("Name").fill("Nour Hassan");
  await page.getByLabel("Email").fill(`nour-${stamp}@example.com`);
  await page.getByLabel("Phone number").fill("12");
  await page.getByLabel("Job title").fill("Physiotherapist");
  await page.getByLabel("Password").fill("nour-pass-1234");
  await page.locator("[data-consent]").check();
  await page.getByRole("button", { name: "Create account" }).last().click();
  await expect(page.getByText("Please enter a valid phone number")).toBeVisible();

  // what was typed is still there after the error
  await expect(page.getByLabel("Name")).toHaveValue("Nour Hassan");
  await expect(page.getByLabel("Job title")).toHaveValue("Physiotherapist");
  await page.getByLabel("Phone number").fill("+20 100 765 4321");
  await page.getByLabel("Password").fill("nour-pass-1234");
  await page.locator("[data-consent]").check();
  await page.getByRole("button", { name: "Create account" }).last().click();
  await expect(page.getByRole("heading", { name: "My courses" })).toBeVisible();

  const admin = await (await browser.newContext()).newPage();
  await adminLogin(admin);
  await admin.goto("/admin/students");
  await expect(admin.locator(`[data-student="nour-${stamp}@example.com"] [data-student-details]`)).toContainText("Physiotherapist · +201007654321");
  const download = admin.waitForEvent("download");
  await admin.locator('[data-export="students"]').click();
  const file = await (await download).path();
  const csv = (await import("node:fs")).readFileSync(file!, "utf8");
  expect(csv).toContain("Phone");
  expect(csv).toContain(`nour-${stamp}@example.com`);
});

test("admin opens a role; a visitor applies with a CV; the admin reviews it and only the admin can open the CV", async ({ page, browser }) => {
  await adminLogin(page);
  await page.goto("/admin/content/jobs");
  await page.locator("[data-add-item]").click();
  const item = page.locator("[data-item]").last();
  await item.locator("[data-field=title] [data-lang=en]").fill(roleTitle);
  await item.locator("[data-field=summary] [data-lang=en]").fill("Coach athletes in our academy.");
  await item.locator("[data-field=open] input").check();
  await item.locator("[data-field=requirements] [data-lang=en]").fill("Certified coach\nTwo years of experience");
  await page.locator("[data-save-collection]").click();
  await expect(page.locator("[data-save-status]")).toContainText("Saved");

  const visitor = await (await browser.newContext()).newPage();
  await visitor.goto("/en/careers");
  await visitor.locator(`[data-job="${roleId}"]`).click();
  await expect(visitor.locator("h1")).toContainText(roleTitle);

  // missing fields are flagged
  await visitor.locator("[data-apply-submit]").click();
  await expect(visitor.getByText("Please check the highlighted fields")).toBeVisible();

  const f = visitor.locator("[data-application-form]");
  await f.getByLabel("Full name").fill("Omar Fathy");
  await f.getByLabel("Email").fill(`omar-${stamp}@example.com`);
  await f.getByLabel("Phone number").fill("01001112222");
  await f.getByLabel("Current job title").fill("Assistant coach");
  await f.getByLabel("City").fill("Alexandria");
  await f.getByLabel(/Years of experience/).fill("3");
  // a renamed program is refused even with a .pdf name
  await visitor.locator("[data-cv-input]").setInputFiles({ name: "cv.pdf", mimeType: "application/pdf", buffer: Buffer.from("MZ not a pdf") });
  await visitor.locator("[data-apply-consent]").check();
  await visitor.locator("[data-apply-submit]").click();
  await expect(visitor.getByText("Attach your CV as a PDF")).toBeVisible();
  await visitor.locator("[data-cv-input]").setInputFiles({ name: "Omar CV.pdf", mimeType: "application/pdf", buffer: pdf });
  await visitor.locator("[data-apply-submit]").click();
  await expect(visitor.locator("[data-application-sent]")).toBeVisible();

  await page.goto("/admin/applications");
  await expect(page.locator("[data-nav-applications]")).toContainText("1");
  const app = page.locator(`[data-application="omar-${stamp}@example.com"]`);
  await expect(app).toContainText(roleTitle);
  await expect(app).toContainText("01001112222");
  const cvHref = await app.locator("[data-cv-link]").getAttribute("href");

  // the CV is private
  const anon = await visitor.request.get(cvHref!);
  expect(anon.status()).toBe(403);
  const own = await page.request.get(cvHref!);
  expect(own.status()).toBe(200);
  expect((await own.body()).subarray(0, 4).toString()).toBe("%PDF");

  await app.locator("select[name=status]").selectOption("shortlisted");
  await app.locator("[data-save-status-app]").click();
  await expect(page.locator(`[data-application="omar-${stamp}@example.com"]`)).toContainText("shortlisted");
  await page.locator(`[data-application="omar-${stamp}@example.com"] [data-delete-application]`).click();
  await expect(page.locator(`[data-application="omar-${stamp}@example.com"]`)).toHaveCount(0);
  expect((await page.request.get(cvHref!)).status()).toBe(404);
});

test("general application and privacy page are linked from every page", async ({ page }) => {
  await page.goto("/en");
  await page.locator("[data-footer-privacy]").click();
  await expect(page.locator("[data-privacy] h1")).toContainText("Privacy policy");
  await expect(page.locator("[data-privacy]")).toContainText("No cookies and no IP addresses are stored");
  await page.locator("[data-footer-careers]").click();
  await page.locator("[data-general-apply]").click();
  await expect(page).toHaveURL(/\/en\/careers\/apply$/);
  await expect(page.locator("[data-application-form]")).toBeVisible();
});

test("visits are counted without cookies and show in the admin dashboard", async ({ page, browser }) => {
  // headless browsers are skipped as bots, so this visitor looks like an ordinary desktop browser
  const ua = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36";
  const visitor = await (await browser.newContext({ userAgent: ua })).newPage();
  const tracked = visitor.waitForRequest((r) => r.url().endsWith("/api/track") && r.method() === "POST");
  await visitor.goto("/en/events");
  await tracked;
  expect(await visitor.context().cookies()).toEqual([]);

  await adminLogin(page);
  await page.goto("/admin/analytics?days=7");
  await expect(page.locator('[data-stat="Visitors"]')).not.toHaveText("0");
  await expect(page.locator("main, body")).toContainText("/en/events");
});
