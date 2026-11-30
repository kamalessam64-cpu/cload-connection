import { test, expect } from "@playwright/test";

const paths = ["", "/science", "/contact", "/courses", "/courses/performance-training-series", "/courses/advanced-program-design", "/courses/science-behind-strength", "/branches/academy", "/branches/facilities", "/branches/corporate", "/branches/coaching"];

for (const locale of ["ar", "en"]) {
  for (const p of paths) {
    test(`${locale}${p || "/"}: metadata, hreflang and no horizontal scroll at 375px`, async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 800 });
      await page.goto(`/${locale}${p}`);
      expect((await page.title()).length).toBeGreaterThan(3);
      await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /.{10,}/);
      await expect(page.locator('link[rel="alternate"][hreflang="ar"]')).toHaveCount(1);
      await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveCount(1);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }
}

test("sitemap lists every page in both locales", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  for (const locale of ["ar", "en"]) for (const p of paths) expect(xml).toContain(`/${locale}${p}<`);
});

test("robots.txt exists", async ({ request }) => {
  expect((await request.get("/robots.txt")).status()).toBe(200);
});

test("UI/UX checklist: skip link first, no sideways scroll on phones, no text under 12 px", async ({ browser }) => {
  const page = await (await browser.newContext({ viewport: { width: 375, height: 812 } })).newPage();
  for (const path of ["/ar", "/en/coaching", "/en/courses", "/ar/hub"]) {
    await page.goto(path);
    await page.keyboard.press("Tab");
    await expect(page.locator("[data-skip-link]")).toBeFocused();
    const r = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      tiny: [...document.querySelectorAll("body *")].filter((e) => e.childElementCount === 0 && e.textContent?.trim() && e.getClientRects().length && parseFloat(getComputedStyle(e).fontSize) < 12).length,
    }));
    expect(r, path).toEqual({ overflow: 0, tiny: 0 });
  }
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#main$/);
});
