import { test, expect, type Page } from "@playwright/test";
import { adminCreds } from "./env";

async function signIn(page: Page) {
  const { email, password } = adminCreds();
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Courses" })).toBeVisible();
}

async function openCourse(page: Page, title: RegExp) {
  await page.goto("/admin");
  await page.getByRole("link", { name: title }).first().click();
  await expect(page.locator("[data-course-form]")).toBeVisible();
}

test("admin discount shows a red percentage sign, the old price struck through, and an Offers filter", async ({ page }) => {
  await signIn(page);
  await openCourse(page, /Performance Training Series/);
  await page.locator("[data-discount]").fill("25");
  await page.locator("[data-discount-ends]").fill("2099-12-31");
  await page.getByRole("button", { name: "Save details" }).click();
  await expect(page.locator("[data-discount]")).toHaveValue("25");

  await page.goto("/en/courses");
  const card = page.locator('[data-course="performance-training-series"]');
  await expect(card.locator("[data-discount-badge]")).toHaveText("-25%");
  await expect(card.locator("[data-price-was]")).toContainText("3,600");
  await expect(card.locator('[data-price="discount"]')).toContainText("2,700");
  await expect(card.locator("[data-price-until]")).toContainText("31 December");

  await page.getByRole("button", { name: "Offers", exact: true }).click();
  await expect(page.locator("[data-course]")).toHaveCount(1);

  // the free course carries the free sign
  await page.getByRole("button", { name: "Offers", exact: true }).click();
  await expect(page.locator('[data-course="science-behind-strength"] [data-free-badge]')).toBeVisible();

  await page.goto("/en/courses/performance-training-series");
  await expect(page.locator("[data-enroll] [data-discount-badge]")).toHaveText("-25%");

  // removing the discount brings the full price back
  await openCourse(page, /Performance Training Series/);
  await page.locator("[data-discount]").fill("");
  await page.getByRole("button", { name: "Save details" }).click();
  await expect(page.locator("[data-discount]")).toHaveValue("");
  await page.goto("/en/courses");
  await expect(page.locator('[data-course="performance-training-series"] [data-discount-badge]')).toHaveCount(0);
});
