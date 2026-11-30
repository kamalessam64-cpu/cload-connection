import { test, expect } from "@playwright/test";

for (const locale of ["ar", "en"]) {
  test(`${locale} home shows the photo hero with stats, four branches, hub, events and a free account`, async ({ page }) => {
    await page.goto(`/${locale}`);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("li[data-branch]")).toHaveCount(4);
    await expect(page.locator("svg[role=group] g[role=button]")).toHaveCount(4);
    await expect(page.locator("[data-page-hero]")).toBeVisible();
    await expect(page.locator("[data-hero-stats] dd")).toHaveCount(3);
    await expect(page.locator("[data-hero-stats]")).toContainText("300");
    await expect(page.locator("[data-hero-primary]")).toHaveAttribute("href", `/${locale}/account`);
    await expect(page.locator("[data-home-hub] [data-hub-item]")).toHaveCount(2);
    await expect(page.locator("[data-home-courses] [data-course]").first()).toBeVisible();
    await expect(page.locator("[data-home-events] [data-event]").first()).toBeVisible();
    await expect(page.locator("[data-home-member] a[href$='/account']")).toBeVisible();
    await expect(page.locator("a[href$='/membership']")).toHaveCount(0);
  });
}

test("curve: selecting a phase shows its description", async ({ page }) => {
  await page.goto("/en");
  await page.locator("svg[role=group] g[role=button]").first().click();
  await expect(page.getByText("Training causes stress and fatigue.")).toBeVisible();
});

test("each branch is a photo card with its new name, leading to its own page", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/en");
  const cards = page.locator("[data-branch-grid] li[data-branch]");
  await expect(cards).toHaveCount(4);
  await expect(cards.locator("img")).toHaveCount(4);
  await expect(cards.first()).toContainText("Coach Education");
  await expect(page.locator("li[data-branch=facilities]")).toContainText("Gym Management");
  await page.locator("li[data-branch=corporate] a").click();
  await expect(page).toHaveURL(/\/en\/branches\/corporate$/);
  await expect(page.locator("[data-branch-photo] img")).toBeVisible();
  await expect(page.getByText("Academy", { exact: true })).toHaveCount(0);
});

test("every branch has its own item in the top menu", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/en");
  const menu = page.locator("[data-mega]");
  await expect(menu.locator('[data-mega-trigger="education"]')).toContainText("Coach Education");
  for (const [name, href] of [["Gym Management", "/en/branches/facilities"], ["Corporate Wellness", "/en/branches/corporate"], ["Online Coaching", "/en/coaching"]]) {
    await expect(menu.getByRole("link", { name, exact: true })).toHaveAttribute("href", href);
  }
});

test("home shows the coach, no removed coach, and every photo loads", async ({ page }) => {
  await page.goto("/en");
  await expect(page.locator("article[data-coach]")).toHaveCount(1);
  await expect(page.locator("article[data-coach]").filter({ hasText: "Yousef" })).toHaveCount(0);
  await expect(page.getByText("MSc Kinesiology, Alexandria University")).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForLoadState("networkidle");
  const broken = await page.evaluate(() => [...document.images].filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.src));
  expect(broken).toEqual([]);
  await expect(page.locator("li[data-proof]")).toHaveCount(5);
});

test("each redesigned page leads with one gold main button, repeated at the end", async ({ page }) => {
  // home: one gold button in the hero, the same one in the final call; the rest are quiet links
  await page.goto("/en");
  const hero = page.locator("[data-page-hero]");
  await expect(hero.locator(".btn-solid")).toHaveCount(1);
  await expect(hero.locator(".btn-line")).toHaveCount(0);
  await expect(page.locator("[data-final-primary]")).toHaveAttribute("href", "/en/account");
  const order = await page.evaluate(() => ["#branches", "[data-home-courses]", "li[data-proof]", "[data-mission]", "[data-home-hub]", "[data-home-member]"].map((sel) => document.querySelector(sel)?.getBoundingClientRect().top ?? -1));
  expect(order.every((y, i) => y > 0 && (i === 0 || y > order[i - 1]))).toBe(true);

  // courses: search is the main action, and the trust section sits before the consult block
  await page.goto("/en/courses");
  await expect(page.locator("[data-search-submit]")).toBeVisible();
  await page.locator("[data-course-search]").fill("strength");
  await page.locator("[data-search-submit]").click();
  await expect(page.locator("[data-courses-trust]")).toContainText("not affiliated");
  await expect(page.locator("[data-consult]")).toHaveClass(/btn-line/);

  // coaching: start in the hero and again at the end, answered questions only, coaches last
  await page.goto("/en/coaching");
  await expect(page.locator("[data-page-hero] .btn-solid")).toHaveCount(1);
  await expect(page.locator("[data-final-start]")).toBeVisible();
  await expect(page.locator("[data-faq-item]")).toHaveCount(2);
  await expect(page.locator("[data-faq-item=payment], [data-faq-item=cancel]")).toHaveCount(0);
  await expect(page.locator("[data-coach-cta]")).toHaveClass(/btn-line/);
});
