import { test, expect } from "@playwright/test";
import { adminCreds } from "./env";

const stamp = Date.now();

for (const locale of ["en", "ar"]) {
  test(`${locale}: facilities and corporate lead with one main button, services, steps and a real story`, async ({ page }) => {
    for (const slug of ["facilities", "corporate"]) {
      await page.goto(`/${locale}/branches/${slug}`);
      const main = page.locator(`[data-branch-detail="${slug}"]`);
      await expect(main).toBeVisible();
      await expect(main.locator("h1")).toHaveCount(1);
      await expect(main.locator("section").first().locator(".btn-solid")).toHaveCount(1);
      await expect(main.locator("[data-branch-services] li")).toHaveCount(3);
      await expect(main.locator("[data-branch-steps] li")).toHaveCount(4);
      await expect(main.locator("[data-branch-story] img")).toBeVisible();
      await expect(main.locator("[data-branch-quote]")).toHaveCount(0); // no testimonial until a real one is added
      await expect(page.getByText("Coming soon")).toHaveCount(0);
    }
  });
}

test("a facility request is checked, sent, and lands in the admin inbox with its details", async ({ page, browser }) => {
  await page.goto("/en/branches/facilities");
  await page.locator("[data-branch-cta]").click();
  await expect(page).toHaveURL(/#request$/);
  const form = page.locator('[data-branch-request="facilities"]');
  await form.locator("[data-branch-request-send]").click();
  await expect(form.getByText("Please fill in the marked fields.")).toBeVisible();
  await expect(form.locator("input[name=name]")).toBeFocused();

  await form.locator("input[name=name]").fill("Omar Gym");
  await form.locator("input[name=email]").fill(`gym-${stamp}@example.com`);
  await form.locator("input[name=organization]").fill(`Iron Box ${stamp}`);
  await form.locator("input[name=city]").fill("Giza");
  await form.locator("input[name=members]").fill("350");
  await form.locator("select[name=need]").selectOption("coaches");
  await form.locator("textarea[name=message]").fill("We open a second branch in January.");
  await form.locator("[data-branch-request-send]").click();
  await expect(page.locator("[data-branch-request-sent]")).toBeVisible();

  const admin = await (await browser.newContext()).newPage();
  const { email, password } = adminCreds();
  await admin.goto("/admin/login");
  await admin.getByLabel("Email").fill(email);
  await admin.getByLabel("Password").fill(password);
  await admin.getByRole("button", { name: "Sign in" }).click();
  await expect(admin.getByRole("heading", { name: "Courses" })).toBeVisible();
  await admin.goto("/admin/inbox");
  const item = admin.locator("[data-inquiry]").filter({ hasText: `gym-${stamp}@example.com` });
  await expect(item).toContainText("facilities");
  await expect(item).toContainText(`Facility or company name: Iron Box ${stamp}`);
  await expect(item).toContainText("Number of members: 350");
  await expect(item).toContainText("What you need most: Training or hiring coaches");
  await expect(item).toContainText("second branch in January");
});

test("the coaching branch page has one main button and points to online coaching", async ({ page }) => {
  await page.goto("/en/branches/coaching");
  await expect(page.locator("[data-pill]")).toHaveCount(1);
  await expect(page.locator("[data-pill]")).toHaveAttribute("href", "/en/coaching");
});
