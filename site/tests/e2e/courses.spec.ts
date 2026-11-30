import { test, expect } from "@playwright/test";

const slugs = ["performance-training-series", "advanced-program-design", "science-behind-strength"];

for (const locale of ["en", "ar"]) {
  test(`${locale} catalog lists three courses`, async ({ page }) => {
    await page.goto(`/${locale}/courses`);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("[data-course]")).toHaveCount(3);
  });

  for (const slug of slugs) {
    test(`/${locale}/courses/${slug} loads with modules, FAQ and an inquiry link`, async ({ page }) => {
      const res = await page.goto(`/${locale}/courses/${slug}`);
      expect(res?.status()).toBe(200);
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page.locator("[data-module]").first()).toBeVisible();
      await page.getByRole("tab", { name: locale === "ar" ? "أسئلة" : "FAQ" }).click();
      await expect(page.locator("[data-faq]")).toHaveCount(3);
      await expect(page.locator('a[href*="/contact?branch=academy"]').first()).toBeVisible();
    });
  }
}

test("search and pills narrow the catalog", async ({ page }) => {
  await page.goto("/en/courses");
  await page.getByRole("button", { name: "Free", exact: true }).click();
  // both recorded workshops are free
  await expect(page.locator("[data-course]")).toHaveCount(2);
  await expect(page.locator('[data-course="advanced-program-design"]')).toBeVisible();
  await expect(page.locator('[data-course="science-behind-strength"]')).toBeVisible();
  await page.getByRole("button", { name: "Free", exact: true }).click();
  await page.getByPlaceholder("Search courses, topics or formats").fill("program design");
  await expect(page.locator("[data-course]")).toHaveCount(1);
});

test("unknown course is 404", async ({ page }) => {
  const res = await page.goto("/en/courses/nope");
  expect(res?.status()).toBe(404);
});
