import { test, expect } from "@playwright/test";

const slugs = ["academy", "facilities", "corporate", "coaching"];

for (const locale of ["ar", "en"]) {
  for (const slug of slugs) {
    test(`/${locale}/branches/${slug} loads with a heading`, async ({ page }) => {
      const res = await page.goto(`/${locale}/branches/${slug}`);
      expect(res?.status()).toBe(200);
      await expect(page.locator("h1")).toHaveCount(1);
      // facilities and corporate take requests on the page itself; the others link to the contact form
      if (slug === "facilities" || slug === "corporate") await expect(page.locator(`[data-branch-request="${slug}"]`)).toBeVisible();
      else await expect(page.locator(`a[href*="/contact?branch=${slug}"]`)).toHaveCount(1);
    });
  }
}

test("unknown branch is 404", async ({ page }) => {
  const res = await page.goto("/en/branches/nope");
  expect(res?.status()).toBe(404);
});

test("science page in production lists only sourced entries", async ({ page }) => {
  const res = await page.goto("/en/science");
  expect(res?.status()).toBe(200);
  await expect(page.getByText("TODO(content)")).toHaveCount(0);
});

for (const locale of ["en", "ar"]) {
  test(`${locale} science page lists NASM and NSCA with outbound links and a non-affiliation note`, async ({ page }) => {
    await page.goto(`/${locale}/science`);
    await expect(page.locator("[data-ref=nasm] a")).toHaveAttribute("href", "https://www.nasm.org/");
    await expect(page.locator("[data-ref=nsca] a")).toHaveAttribute("href", "https://www.nsca.com/");
    await expect(page.locator("main")).toContainText(locale === "ar" ? "غير تابعة" : "not affiliated");
  });
}
