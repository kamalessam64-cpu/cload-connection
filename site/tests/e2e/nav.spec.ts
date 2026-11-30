import { test, expect } from "@playwright/test";

test("phone menu opens, lists every page and navigates", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/en");
  await page.locator("[data-menu-open]").click();
  const menu = page.locator("[data-mobile-menu]");
  await expect(menu).toBeVisible();
  for (const label of ["Coach Education", "Gym Management", "Corporate Wellness", "Online Coaching", "Courses", "Knowledge hub", "Events", "Science", "Contact"]) await expect(menu.getByRole("link", { name: label, exact: true })).toBeVisible();
  await menu.getByRole("link", { name: "Courses", exact: true }).click();
  await expect(page).toHaveURL(/\/en\/courses$/);
  await expect(page.locator("[data-mobile-menu]")).toHaveCount(0);
});

test("phone menu closes with its button and works in Arabic", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/ar");
  await page.locator("[data-menu-open]").click();
  await expect(page.locator("[data-mobile-menu]").getByRole("link", { name: "الكورسات" })).toBeVisible();
  await page.locator("[data-menu-close]").click();
  await expect(page.locator("[data-mobile-menu]")).toHaveCount(0);
});

test("the header stays on screen and marks the current page", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/en/courses");
  await page.mouse.wheel(0, 1500);
  await expect(page.locator("[data-site-nav]")).toBeInViewport();
  await expect(page.locator('[data-mega-trigger="education"]')).toHaveClass(/text-gold/);
});
