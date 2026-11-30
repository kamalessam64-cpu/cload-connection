import { test, expect } from "@playwright/test";

test("/ar is rtl and /en is ltr", async ({ page }) => {
  await page.goto("/ar");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.locator("html")).toHaveAttribute("lang", "ar");
  await page.goto("/en");
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
});

test("unknown pages show localized not-found", async ({ page }) => {
  const res = await page.goto("/ar/nope");
  expect(res?.status()).toBe(404);
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("الصفحة غير موجودة");
  const fr = await page.goto("/fr");
  expect(fr?.status()).toBe(404);
});
