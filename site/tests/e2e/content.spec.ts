import { test, expect, type Page } from "@playwright/test";
import { adminCreds } from "./env";

test.describe.configure({ mode: "serial" });

async function adminLogin(page: Page) {
  const { email, password } = adminCreds();
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Courses" })).toBeVisible();
}

// a 1x1 PNG
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");

test("admin rewrites the home headline in both languages", async ({ page }) => {
  await adminLogin(page);
  await page.locator("[data-nav-content]").click();
  await page.locator("[data-hub=text]").click();
  await page.locator("[data-ns=home]").click();
  await page.getByLabel("home.heroTitle English").fill("Train with a system, not a guess.");
  await page.getByLabel("home.heroTitle Arabic").fill("تدرّب بنظام، لا بالتخمين.");
  await page.locator("[data-save-text]").click();
  await expect(page.locator("[data-text-key='home.heroTitle']")).toContainText("edited");

  await page.goto("/en");
  await expect(page.locator("h1")).toHaveText("Train with a system, not a guess.");
  await page.goto("/ar");
  await expect(page.locator("h1")).toHaveText("تدرّب بنظام، لا بالتخمين.");

  // search finds the edited text; clearing restores the original
  await page.goto("/admin/content/text?q=guess");
  await expect(page.locator("[data-text-key='home.heroTitle']")).toBeVisible();
  await page.goto("/admin/content/text?ns=home");
  await page.getByLabel("home.heroTitle English").fill("");
  await page.getByLabel("home.heroTitle Arabic").fill("");
  await page.locator("[data-save-text]").click();
  await expect(page.locator("[data-text-key='home.heroTitle']")).not.toContainText("edited");
  await page.goto("/en");
  await expect(page.locator("h1")).toHaveText("Performance is not random. It is engineered.");
});

test("admin adds a coach with a photo, and they appear on the site", async ({ page }) => {
  await adminLogin(page);
  await page.goto("/admin/content/team");
  await page.locator("[data-add-item]").click();
  const item = page.locator("[data-item]").last();
  await item.locator("[data-field=name] [data-lang=en]").fill("Sara Ali");
  await item.locator("[data-field=name] [data-lang=ar]").fill("سارة علي");
  await item.locator("[data-field=role] [data-lang=en]").fill("Nutrition coach");
  await item.locator("[data-field=credentials] [data-lang=en]").fill("Sports nutrition diploma\nCertified coach");
  await item.locator("[data-image-input]").setInputFiles({ name: "sara.png", mimeType: "image/png", buffer: PNG });
  await expect(item.locator("[data-image-field] img")).toHaveAttribute("src", /\/api\/media\/\d+/);
  await page.locator("[data-save-collection]").click();
  await expect(page.locator("[data-save-status]")).toContainText("Saved 2 coaches");

  await page.goto("/en");
  await expect(page.locator("article[data-coach=sara-ali]")).toContainText("Sports nutrition diploma");
  await page.goto("/ar");
  await expect(page.locator("article[data-coach=sara-ali]")).toContainText("سارة علي");
});

test("admin adds a branch and a work item for it; unfinished items are left out", async ({ page }) => {
  await adminLogin(page);
  await page.goto("/admin/content/branches");
  await page.locator("[data-add-item]").click();
  let item = page.locator("[data-item]").last();
  await item.locator("[data-branch-slug]").fill("youth-academy");
  item = page.locator("[data-item]").last();
  await item.locator("[data-field=title] [data-lang=en]").fill("Youth Academy");
  await item.locator("[data-field=title] [data-lang=ar]").fill("أكاديمية الناشئين");
  await item.locator("[data-field=summary] [data-lang=en]").fill("Athletic development for young players.");
  await page.locator("[data-add-item]").click(); // left empty on purpose
  await page.locator("[data-save-collection]").click();
  await expect(page.locator("[data-save-status]")).toContainText("Saved 5 branches. 1 unfinished item was left out");

  await page.goto("/admin/content/work");
  await page.locator("[data-add-item]").click();
  const work = page.locator("[data-item]").last();
  await work.locator("[data-field=branch] select").selectOption("youth-academy");
  await work.locator("[data-field=text] [data-lang=en]").fill("First youth assessment day.");
  await work.locator("[data-field=date] input").fill("2026-12");
  await page.locator("[data-save-collection]").click();
  await expect(page.locator("[data-save-status]")).toContainText("Saved");

  await page.goto("/en/branches/youth-academy");
  await expect(page.locator("h1")).toHaveText("Youth Academy");
  await expect(page.locator("li[data-proof]")).toContainText("First youth assessment day.");
  await page.goto("/en");
  await expect(page.locator("li[data-branch=youth-academy]")).toBeVisible();
  await page.goto("/en/contact");
  await expect(page.locator("select[name=branch] option[value=youth-academy]")).toHaveCount(1);
});

test("restoring a list brings back the original content", async ({ page }) => {
  await adminLogin(page);
  for (const name of ["branches", "work", "team"]) {
    await page.goto(`/admin/content/${name}`);
    await page.getByRole("button", { name: "Restore original" }).click();
    await expect(page).toHaveURL(new RegExp(`/admin/content/${name}$`));
  }
  const missing = await page.goto("/en/branches/youth-academy");
  expect(missing?.status()).toBe(404);
  await page.goto("/en");
  await expect(page.locator("article[data-coach]")).toHaveCount(1);
});
