import { test, expect, type Browser, type Page } from "@playwright/test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { adminCreds } from "./env";

test.describe.configure({ mode: "serial" });

const stamp = Date.now();
const email = `reset-${stamp}@example.com`;
const OUTBOX = "data/e2e/outbox";

async function signUp(browser: Browser, name: string, mail: string, password = "first-pass-123"): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  await page.goto("/en/account");
  await page.getByRole("tab", { name: "Create account" }).click();
  await page.getByLabel("Name").fill(name);
  await page.getByLabel("Email").fill(mail);
  await page.getByLabel("Phone number").fill("+20 100 555 0199");
  await page.getByLabel("Job title").fill("Coach");
  await page.getByLabel("Password").fill(password);
  await page.locator("[data-consent]").check();
  await page.getByRole("button", { name: "Create account" }).last().click();
  await expect(page.getByRole("heading", { name: "My courses" })).toBeVisible();
  return page;
}

/** The newest email sent to an address, from the test outbox. */
function lastMailTo(to: string): { subject: string; text: string } | undefined {
  let files: string[] = [];
  try {
    files = readdirSync(OUTBOX).sort();
  } catch {}
  return files
    .map((f) => JSON.parse(readFileSync(join(OUTBOX, f), "utf8")) as { to: string; subject: string; text: string })
    .filter((m) => m.to === to)
    .at(-1);
}

test("forgot password: a one-time link resets it and signs out other devices", async ({ browser }) => {
  const oldDevice = await signUp(browser, "Rana Reset", email);

  const page = await (await browser.newContext()).newPage();
  await page.goto("/en/account");
  await page.locator("[data-forgot-link]").click();
  await expect(page).toHaveURL(/\/en\/account\/forgot$/);
  // the answer is the same for an email with no account
  await page.getByLabel("Email").fill(`nobody-${stamp}@example.com`);
  await page.getByRole("button", { name: "Send the link" }).click();
  await expect(page.locator("[data-reset-sent]")).toBeVisible();
  expect(lastMailTo(`nobody-${stamp}@example.com`)).toBeUndefined();

  await page.goto("/en/account/forgot");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send the link" }).click();
  await expect(page.locator("[data-reset-sent]")).toBeVisible();
  const mail = lastMailTo(email)!;
  expect(mail.subject).toContain("Reset");
  const link = /https?:\/\/[^\s]*\/en\/account\/reset\?token=[\w-]+/.exec(mail.text)![0];
  const path = new URL(link).pathname + new URL(link).search;

  await page.goto(path);
  await page.getByLabel("New password", { exact: true }).fill("second-pass-456");
  await page.getByLabel("New password again").fill("different-789");
  await page.getByRole("button", { name: "Save the new password" }).click();
  await expect(page.locator("[data-reset-error]")).toContainText("not the same");
  await page.getByLabel("New password", { exact: true }).fill("second-pass-456");
  await page.getByLabel("New password again").fill("second-pass-456");
  await page.getByRole("button", { name: "Save the new password" }).click();
  await expect(page.locator("[data-reset-done]")).toBeVisible();

  // the other device is signed out; the link cannot be used again
  await oldDevice.goto("/en/account");
  await expect(oldDevice.getByRole("tab", { name: "Create account" })).toBeVisible();
  await page.goto(path);
  await expect(page.locator("[data-reset-invalid]")).toBeVisible();

  const again = await (await browser.newContext()).newPage();
  await again.goto("/en/account");
  await again.getByLabel("Email").fill(email);
  await again.getByLabel("Password").fill("second-pass-456");
  await again.getByRole("button", { name: "Sign in" }).last().click();
  await expect(again.getByRole("heading", { name: "My courses" })).toBeVisible();
});

test("a member downloads their data and deletes their account", async ({ browser }) => {
  const mail = `leaver-${stamp}@example.com`;
  const page = await signUp(browser, "Lea Leaver", mail);
  const res = await page.request.get("/api/account/export");
  expect(res.status()).toBe(200);
  expect(res.headers()["content-disposition"]).toContain("attachment");
  const data = (await res.json()) as { account: { email: string; password_hash?: string } };
  expect(data.account.email).toBe(mail);
  expect(JSON.stringify(data)).not.toContain("scrypt$");

  await page.locator("[data-open-delete]").click();
  const form = page.locator("[data-delete-form]");
  await form.getByLabel("Your password").fill("first-pass-123");
  await form.locator("[data-delete-confirm]").fill("remove");
  await form.locator("[data-confirm-delete]").click();
  await expect(page.locator("[data-delete-error]")).toContainText("DELETE");
  await form.getByLabel("Your password").fill("first-pass-123");
  await form.locator("[data-delete-confirm]").fill("DELETE");
  await form.locator("[data-confirm-delete]").click();
  await expect(page.locator("[data-account-deleted]")).toBeVisible();

  const back = await (await browser.newContext()).newPage();
  await back.goto("/en/account");
  await back.getByLabel("Email").fill(mail);
  await back.getByLabel("Password").fill("first-pass-123");
  await back.getByRole("button", { name: "Sign in" }).last().click();
  await expect(back.getByRole("heading", { name: "My courses" })).toHaveCount(0);
});

test("the admin sees where data lives, that backups are off, and can add an intro video to a page", async ({ browser }) => {
  const admin = await (await browser.newContext()).newPage();
  const { email: adminEmail, password } = adminCreds();
  await admin.goto("/admin/login");
  await admin.getByLabel("Email").fill(adminEmail);
  await admin.getByLabel("Password").fill(password);
  await admin.getByRole("button", { name: "Sign in" }).click();
  await expect(admin.getByRole("heading", { name: "Courses" })).toBeVisible();

  // this test server runs in production mode on its own disk: the warning must say so
  await expect(admin.locator("[data-storage-warning]")).toBeVisible();
  await admin.locator("[data-nav-backups]").click();
  await expect(admin.locator("[data-db-status]")).toHaveAttribute("data-db-status", "temporary");
  await expect(admin.locator("[data-files-status]")).toHaveAttribute("data-files-status", "local");
  await expect(admin.locator("[data-backups-off]")).toBeVisible();

  await admin.goto("/admin/content/photos");
  const coaching = admin.locator('[data-item="coaching"]');
  await coaching.locator("[data-item-toggle]").click();
  await coaching.locator("[data-video-link]").fill("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
  await admin.locator("[data-save-collection]").click();
  await expect(admin.locator("[data-save-status]")).toContainText("Saved");

  const visitor = await (await browser.newContext()).newPage();
  await visitor.goto("/en/coaching");
  await expect(visitor.locator("iframe")).toHaveCount(0); // nothing third-party loads before a tap
  await visitor.locator("[data-intro-video]").click();
  await expect(visitor.locator("[data-intro-dialog]")).toBeVisible();
  await visitor.locator("[data-video-embed-start]").click();
  await expect(visitor.locator("[data-intro-dialog] iframe")).toHaveAttribute("src", /youtube-nocookie\.com\/embed\/dQw4w9WgXcQ/);
  await visitor.keyboard.press("Escape");
  await expect(visitor.locator("[data-intro-dialog]")).toHaveCount(0);
});
