import { test, expect } from "@playwright/test";
import { adminCreds } from "./env";

const stamp = Date.now();

test("every page carries the security headers", async ({ request }) => {
  for (const path of ["/en", "/ar/coaching", "/admin/login"]) {
    const res = await request.get(path);
    const h = res.headers();
    expect(h["content-security-policy"], path).toContain("frame-ancestors 'none'");
    expect(h["content-security-policy"], path).toContain("https://www.youtube-nocookie.com");
    expect(h["x-frame-options"]).toBe("DENY");
    expect(h["x-content-type-options"]).toBe("nosniff");
    expect(h["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(h["x-powered-by"]).toBeUndefined();
  }
});

test("structured data on the home, course and coaching pages is valid JSON with the right types", async ({ page }) => {
  const types = async (path: string) => {
    await page.goto(path);
    const blocks = await page.locator("script[type='application/ld+json']").allTextContents();
    return blocks.flatMap((b) => {
      const j = JSON.parse(b) as { "@type": string } | { "@type": string }[];
      return (Array.isArray(j) ? j : [j]).map((x) => x["@type"]);
    });
  };
  expect(await types("/en")).toEqual(expect.arrayContaining(["Organization", "WebSite"]));
  expect(await types("/en/courses/science-behind-strength")).toEqual(expect.arrayContaining(["Course", "FAQPage"]));
  expect(await types("/ar/coaching")).toContain("FAQPage");
});

test("the site can be installed as an app", async ({ page, request }) => {
  await page.goto("/en");
  const href = await page.locator("link[rel=manifest]").getAttribute("href");
  expect(href).toBeTruthy();
  const manifest = (await (await request.get(href!)).json()) as { short_name: string; display: string; icons: { src: string; purpose?: string }[]; shortcuts: { url: string }[] };
  expect(manifest).toMatchObject({ short_name: "Peak", display: "standalone" });
  expect(manifest.icons.some((i) => i.purpose === "maskable")).toBe(true);
  for (const i of manifest.icons) expect((await request.get(i.src)).status()).toBe(200);
  expect(manifest.shortcuts.map((s) => s.url)).toContain("/ar/train");
  await expect(page.locator("meta[name=theme-color]")).toHaveAttribute("content", "#07122E");
});

test("the knowledge hub has an RSS feed that readers can find", async ({ page, request }) => {
  await page.goto("/en/hub");
  const feed = await page.locator("link[type='application/rss+xml']").getAttribute("href");
  expect(feed).toMatch(/\/en\/hub\/rss\.xml$/);
  const res = await request.get(feed!);
  expect(res.headers()["content-type"]).toContain("application/rss+xml");
  const xml = await res.text();
  expect(xml).toContain("<rss version=\"2.0\"");
  expect((xml.match(/<item>/g) ?? []).length).toBeGreaterThan(0);
});

test("testimonials stay hidden until the admin publishes them with permission", async ({ browser }) => {
  const admin = await (await browser.newContext()).newPage();
  const { email, password } = adminCreds();
  await admin.goto("/admin/login");
  await admin.getByLabel("Email").fill(email);
  await admin.getByLabel("Password").fill(password);
  await admin.getByRole("button", { name: "Sign in" }).click();
  await expect(admin.getByRole("heading", { name: "Courses" })).toBeVisible();

  await admin.goto("/admin/content/testimonials");
  await admin.locator("[data-add-item]").click();
  const item = admin.locator("[data-item]").last();
  await item.locator("[data-field=quote] [data-lang=en]").fill(`The workshop changed how our team moves ${stamp}`);
  await item.locator("[data-field=name] input").fill("Head of HR");
  await item.locator("[data-field=branch] select").selectOption("corporate");
  await admin.locator("[data-save-collection]").click();
  await expect(admin.locator("[data-save-status]")).toContainText("Saved");

  const visitor = await (await browser.newContext()).newPage();
  await visitor.goto("/en");
  await expect(visitor.getByText(`changed how our team moves ${stamp}`)).toHaveCount(0);

  // the editor folds entries after saving; open it again if needed
  const toggle = item.locator("[data-item-toggle]");
  if ((await toggle.getAttribute("aria-expanded")) !== "true") await toggle.click();
  await item.locator("[data-field=approved] input").check();
  await admin.locator("[data-save-collection]").click();
  await expect(admin.locator("[data-save-status]")).toContainText("Saved");
  await visitor.goto("/en");
  await expect(visitor.locator("[data-testimonial]").filter({ hasText: `changed how our team moves ${stamp}` })).toBeVisible();
  await visitor.goto("/en/branches/corporate");
  await expect(visitor.locator("[data-testimonial]").filter({ hasText: `changed how our team moves ${stamp}` })).toBeVisible();
  await visitor.goto("/en/branches/facilities");
  await expect(visitor.getByText(`changed how our team moves ${stamp}`)).toHaveCount(0);
});
