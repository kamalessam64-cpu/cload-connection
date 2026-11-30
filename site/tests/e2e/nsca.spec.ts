import { test, expect, type Page, type Browser } from "@playwright/test";
import { adminCreds } from "./env";

test.describe.configure({ mode: "serial" });

const stamp = Date.now();
const eventTitle = `Sprint Clinic ${stamp}`;
const eventId = `sprint-clinic-${stamp}`;
const searchArticle = "volume-intensity-progressive-overload";
const ohsa = "overhead-squat-assessment";
const a = { name: "Article Reader", email: `member-${stamp}@example.com`, password: "member-pass-123" };
const b = { name: "Late Comer", email: `late-${stamp}@example.com`, password: "late-pass-1234" };

async function adminLogin(page: Page) {
  const { email, password } = adminCreds();
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Courses" })).toBeVisible();
}

async function signUp(browser: Browser, who: typeof a, next: string): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  await page.goto(`/en/account?next=${encodeURIComponent(next)}`);
  await page.getByRole("tab", { name: "Create account" }).click();
  await page.getByLabel("Name").fill(who.name);
  await page.getByLabel("Email").fill(who.email);
  await page.getByLabel("Password").fill(who.password);
  await page.getByLabel("Phone number").fill("+20 100 123 4567");
  await page.getByLabel("Job title").fill("Coach");
  await page.locator("[data-consent]").check();
  await page.getByRole("button", { name: "Create account" }).last().click();
  await expect(page).toHaveURL(new RegExp(next.replace(/[/?]/g, "\\$&") + "$"));
  return page;
}

test("mega menu opens with live links, and search finds hub items", async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  await page.goto("/en");
  await page.locator('[data-mega-trigger="education"]').click();
  const panel = page.locator('[data-mega-panel="education"]');
  await expect(panel).toBeVisible();
  await panel.getByRole("link", { name: /Knowledge hub/ }).click();
  await expect(page).toHaveURL(/\/en\/hub$/);

  await page.locator("[data-search-open]").click();
  await page.locator("[data-search-dialog] [data-search-input]").fill("progressive overload");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/en\/search\?q=progressive/);
  await expect(page.locator(`[data-search-result="/hub/${searchArticle}"]`)).toBeVisible();
});

test("knowledge hub filters by type and by articles with an exam; there is no paid membership", async ({ page }) => {
  await page.goto("/en/hub");
  await expect(page.locator("[data-hub-item]")).toHaveCount(12);
  await page.locator('[data-filter-kind="video"]').click();
  await expect(page.locator("[data-hub-item]")).toHaveCount(1);
  await page.locator('[data-filter-kind="video"]').click();
  await page.locator("[data-filter-exam]").click();
  await expect(page.locator("[data-hub-item]")).toHaveCount(11);
  // every hub photo carries a real description
  for (const alt of await page.locator("[data-hub-item] img").evaluateAll((els) => els.map((e) => e.getAttribute("alt") ?? ""))) expect(alt.length).toBeGreaterThan(20);

  const res = await page.goto("/en/membership");
  expect(res?.status()).toBe(404);
});

test("an article reads easily: contents list, adjustable text, described photos, and the exam asks visitors to sign in", async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  await page.goto(`/en/hub/${ohsa}`);
  await expect(page.locator("h1")).toContainText("Overhead Squat Assessment");
  await expect(page.locator("[data-read-time]")).toContainText("minutes read");
  await expect(page.locator("[data-contents] a")).not.toHaveCount(0);
  await page.locator("[data-contents] a", { hasText: "Score each problem" }).click();
  await expect(page).toHaveURL(/#score-each-problem-from-1-to-3$/);
  await expect(page.locator("[data-cover] figcaption")).toContainText("Pexels");
  await expect(page.locator(".prose-peak")).toContainText("Body weight only");
  expect(await page.locator(".prose-peak img").count()).toBe(0);
  await expect(page.locator(".prose-peak table").first()).toBeVisible();

  await page.locator('[data-reader-size] button[aria-label="Larger text"]').click();
  await expect(page.locator("#reader")).toHaveAttribute("data-size", "l");
  await page.reload();
  await expect(page.locator("#reader")).toHaveAttribute("data-size", "l");

  await expect(page.locator("[data-article-exam]")).toContainText("10 questions");
  await expect(page.locator("[data-exam-signin]")).toBeVisible();
  // the answers never reach the browser
  expect(await page.content()).not.toContain('"correct"');
});

test("a reader passes the article exam and gets a verifiable certificate", async ({ browser }) => {
  const page = await signUp(browser, { name: "Exam Reader", email: `reader-${stamp}@example.com`, password: "reader-pass-123" }, "/en/hub/growth-happens-after-training");
  await page.locator("[data-exam-start]").click();
  const next = () => page.locator("[data-exam-next]").click();
  const answer = async () => {
    const type = await page.locator("[data-question-type]").getAttribute("data-question-type");
    if (type === "ordering") {
      const want = ["Fatigue", "Recovery", "Supercompensation", "Detraining"];
      for (let i = 0; i < want.length; i++) {
        for (let guard = 0; guard < 6; guard++) {
          const texts = await page.locator("[data-order-item]").allInnerTexts();
          const j = texts.findIndex((t) => t.includes(want[i]));
          if (j === i) break;
          await page.locator("[data-order-item]").nth(j).getByRole("button", { name: "Move up" }).click();
        }
      }
    } else if (type === "truefalse") {
      await page.getByLabel("False").check();
    } else if (type === "multiple") {
      for (const l of ["Rest", "Food", "Sleep"]) await page.getByLabel(l, { exact: true }).check();
    } else {
      const text = await page.locator("[data-question-type]").innerText();
      await page.getByLabel(text.includes("too late") ? "The gain fades back to baseline" : "Above the old baseline for a while").check();
    }
  };
  for (let i = 0; i < 5; i++) {
    await expect(page.locator("[data-question-type]")).toHaveCount(1);
    const shown = await page.locator("[data-question-type]").innerText();
    await answer();
    await next();
    // let the question finish animating out before reading the next one
    await page.waitForTimeout(800);
    if (i < 4) expect(await page.locator("[data-question-type]").innerText()).not.toBe(shown);
  }
  await expect(page.locator("[data-exam-result=passed]")).toBeVisible();
  await page.locator("[data-certificate-link]").click();
  await expect(page.locator("[data-certificate]")).toBeVisible();
  await expect(page.locator("[data-student]")).toHaveText("Exam Reader");
  await expect(page.locator("[data-certificate]")).toContainText("has passed the knowledge assessment for");
  await expect(page.locator("[data-certificate]")).toContainText("Growth happens after training");
  const code = (await page.locator("[data-code]").innerText()).trim();
  await page.goto("/en/account");
  await expect(page.locator(`[data-my-certificate="${code}"]`)).toBeVisible();
  await page.goto("/en/hub/growth-happens-after-training");
  await expect(page.locator("[data-exam-done]")).toBeVisible();
});

test("admin adds an event with one seat; the first student gets it, the second finds it full", async ({ page, browser }) => {
  await adminLogin(page);
  await page.goto("/admin/content/events");
  await page.locator("[data-add-item]").click();
  const item = page.locator("[data-item]").last();
  await item.locator("[data-field=title] [data-lang=en]").fill(eventTitle);
  await item.locator("[data-field=summary] [data-lang=en]").fill("Acceleration and top speed for coaches.");
  await item.locator("[data-field=month] input").fill("2099-01");
  await item.locator("[data-field=day] input").fill("15");
  await item.locator("[data-field=seats] input").fill("1");
  await item.locator("[data-field=priceEgp] input").fill("0");
  await page.locator("[data-save-collection]").click();
  await expect(page.locator("[data-save-status]")).toContainText("Saved");

  await page.goto("/en/events");
  const card = page.locator(`[data-event="${eventId}"]`);
  await expect(card).toContainText("1 seat left");
  await expect(card).toContainText("Free");

  const first = await signUp(browser, a, `/en/events/${eventId}`);
  await first.locator("[data-register]").click();
  await expect(first.locator("[data-register-done]")).toBeVisible();
  await first.goto("/en/account");
  await expect(first.locator("[data-account-events]")).toContainText(eventTitle);

  const second = await signUp(browser, b, `/en/events/${eventId}`);
  await expect(second.locator("[data-seats]")).toContainText("Fully booked");
  await expect(second.locator("[data-register]")).toHaveCount(0);

  await page.goto("/admin/registrations");
  await expect(page.locator(`[data-registrations="${eventId}"]`)).toContainText(a.email);
});

