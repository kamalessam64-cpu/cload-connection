import { test, expect, type Locator, type Page } from "@playwright/test";
import { adminCreds } from "./env";

test.describe.configure({ mode: "serial" });

const slug = "e2e-exam-course";
const student = { name: "Exam Student", email: `exam-${Date.now()}@example.com`, password: "exam-pass-123" };
let certCode = "";

async function adminLogin(page: Page) {
  const { email, password } = adminCreds();
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Courses" })).toBeVisible();
}

async function openAddLesson(page: Page) {
  const details = page.locator("[data-add-lesson]").first();
  await details.evaluate((d) => {
    (d as HTMLDetailsElement).open = true;
  });
  return details.locator("form");
}

async function question(editor: Locator, i: number, type: string, text: string) {
  if (i > 0) await editor.locator("[data-add-question]").click();
  const q = editor.locator(`[data-question='${i}']`);
  await q.locator("[data-q-type]").selectOption(type);
  await q.locator("[data-q-en]").fill(text);
  return q;
}

test("admin builds a course with every question type and a timed speed round", async ({ page }) => {
  await adminLogin(page);
  await page.goto("/admin/courses/new");
  await page.getByLabel("Title (English)").fill("E2E Exam Course");
  await page.getByLabel("العنوان (عربي)").fill("كورس الاختبار");
  await page.getByLabel("Slug (web address)").fill(slug);
  await page.getByLabel("Free course").check();
  await page.getByLabel("Certificate", { exact: true }).check();
  await page.getByRole("button", { name: "Create course" }).click();
  await expect(page).toHaveURL(/\/admin\/courses\/\d+$/);

  await page.locator("[data-add-module] input[name=titleEn]").fill("Module one");
  await page.getByRole("button", { name: "Add module" }).click();

  let form = await openAddLesson(page);
  await form.locator("select[name=type]").selectOption("article");
  await form.locator("input[name=titleEn]").fill("Before the exam");
  await form.locator("textarea[name=bodyEn]").fill("Power is force times velocity.");
  await form.getByRole("button", { name: "Add lesson" }).click();
  await expect(page.locator("[data-admin-lesson]")).toHaveCount(1);

  // a one-question round with the shortest timer
  form = await openAddLesson(page);
  await form.locator("select[name=type]").selectOption("exam");
  await form.locator("input[name=titleEn]").fill("Speed round");
  let editor = form.locator("[data-exam-editor]");
  await editor.locator("input[name=passMark]").fill("100");
  let q = await question(editor, 0, "truefalse", "Recovery comes after fatigue");
  await q.locator("[data-tf=true]").check();
  await q.locator("[data-seconds]").fill("10");
  await expect(editor).toContainText("1 of 1 questions ready");
  await form.getByRole("button", { name: "Add lesson" }).click();
  await expect(page.locator("[data-admin-lesson]")).toHaveCount(2);

  // the final exam with all eight types
  form = await openAddLesson(page);
  await form.locator("select[name=type]").selectOption("exam");
  await form.locator("input[name=titleEn]").fill("Final exam");
  editor = form.locator("[data-exam-editor]");
  await editor.locator("input[name=passMark]").fill("70");
  await editor.locator("input[name=maxAttempts]").fill("3");

  q = await question(editor, 0, "single", "Power equals?");
  await expect(q.locator("[data-seconds]")).toHaveValue("30");
  await q.locator("[data-opt-en='0']").fill("Mass");
  await q.locator("[data-opt-en='1']").fill("Force x Velocity");
  await q.locator("[data-correct='1']").check();

  q = await question(editor, 1, "multiple", "Pick the strength qualities");
  await expect(q.locator("[data-seconds]")).toHaveValue("45");
  await q.locator("[data-add-option]").click();
  await q.locator("[data-opt-en='0']").fill("Max strength");
  await q.locator("[data-opt-en='1']").fill("Colour");
  await q.locator("[data-opt-en='2']").fill("Power");
  await q.locator("[data-correct='0']").check();
  await q.locator("[data-correct='2']").check();

  q = await question(editor, 2, "truefalse", "A deload is planned");
  await q.locator("[data-tf=true]").check();

  q = await question(editor, 3, "short", "What does RPE stand for?");
  await q.locator("[data-accepted]").fill("Rate of perceived exertion\nمعدل الجهد المدرك");

  q = await question(editor, 4, "numeric", "Body-weight multiple before depth jumps?");
  await q.locator("[data-answer]").fill("1.5");
  await q.locator("[data-tolerance]").fill("0.1");

  q = await question(editor, 5, "ordering", "Order the adaptation phases");
  await q.locator("[data-add-option]").click();
  await q.locator("[data-opt-en='0']").fill("Fatigue");
  await q.locator("[data-opt-en='1']").fill("Recovery");
  await q.locator("[data-opt-en='2']").fill("Supercompensation");

  q = await question(editor, 6, "matching", "Match the term to what it measures");
  await q.locator("[data-left-en='0']").fill("RPE");
  await q.locator("[data-right-en='0']").fill("Effort");
  await q.locator("[data-left-en='1']").fill("VBT");
  await q.locator("[data-right-en='1']").fill("Bar speed");

  q = await question(editor, 7, "essay", "Explain supercompensation in two sentences");
  await expect(q.locator("[data-seconds]")).toHaveValue("300");
  await q.locator("[data-points]").fill("2");
  await q.locator("[data-guidance]").fill("Mentions recovery and timing of the next session");

  await expect(editor).toContainText("8 of 8 questions ready");
  await form.getByRole("button", { name: "Add lesson" }).click();
  await expect(page.locator("[data-admin-lesson]")).toHaveCount(3);

  await page.locator("[data-publish]").click();
  await expect(page.locator("[data-published=true]")).toBeVisible();
});

async function startExam(page: Page, title: string) {
  await page.getByRole("link", { name: new RegExp(title) }).click();
  await expect(page.locator("[data-exam-start]")).toBeVisible();
  await page.locator("[data-exam-start]").click();
  await expect(page.locator("[data-exam-running]")).toBeVisible();
}

test("timers, every answer type, essay review and the signed certificate", async ({ page, browser }) => {
  test.setTimeout(120000);
  await page.goto(`/en/account?next=${encodeURIComponent(`/en/learn/${slug}`)}`);
  await page.getByRole("tab", { name: "Create account" }).click();
  await page.getByLabel("Name").fill(student.name);
  await page.getByLabel("Email").fill(student.email);
  await page.getByLabel("Password").fill(student.password);
  await page.getByLabel("Phone number").fill("+20 100 123 4567");
  await page.getByLabel("Job title").fill("Coach");
  await page.locator("[data-consent]").check();
  await page.getByRole("button", { name: "Create account" }).last().click();
  await expect(page).toHaveURL(new RegExp(`/en/learn/${slug}`));
  await page.getByRole("button", { name: "Mark as complete" }).click();
  await expect(page.getByRole("button", { name: "Completed" })).toBeVisible();

  // speed round: let the 10 second timer run out, the exam submits on its own and fails
  await startExam(page, "Speed round");
  await expect(page.locator("[data-timer]")).toBeVisible();
  expect(Number(await page.locator("[data-timer]").getAttribute("data-timer"))).toBeLessThanOrEqual(10);
  await expect(page.locator("[data-exam-result=failed]")).toBeVisible({ timeout: 20000 });
  await expect(page.locator("[data-result-question]").first()).toHaveAttribute("data-status", "wrong");
  // retry and answer in time
  await page.locator("[data-retry]").click();
  await page.locator("[data-exam-start]").click();
  await page.getByLabel("True").check();
  await page.locator("[data-exam-next]").click();
  await expect(page.locator("[data-exam-result=passed]")).toBeVisible();

  // final exam: one question at a time
  await page.goto(`/en/learn/${slug}`);
  await startExam(page, "Final exam");
  // the answers are never sent to the browser
  const html = await page.content();
  for (const secret of ["Rate of perceived exertion", "\"correct\"", "Mentions recovery"]) expect(html).not.toContain(secret);

  const next = () => page.locator("[data-exam-next]").click();
  await expect(page.locator("[data-question-type=single]")).toBeVisible();
  await page.getByLabel("Force x Velocity").check();
  await next();
  await expect(page.locator("[data-question-type=multiple]")).toBeVisible();
  await page.getByLabel("Max strength").check();
  await page.getByLabel("Power", { exact: true }).check();
  await next();
  await expect(page.locator("[data-question-type=truefalse]")).toBeVisible();
  await page.getByLabel("True").check();
  await next();
  await expect(page.locator("[data-question-type=short]")).toBeVisible();
  await page.locator("[data-answer-input]").fill("  rate of PERCEIVED exertion ");
  await next();
  await expect(page.locator("[data-question-type=numeric]")).toBeVisible();
  await page.locator("[data-answer-input]").fill("1.45");
  await next();
  await expect(page.locator("[data-question-type=ordering]")).toBeVisible();
  const want = ["Fatigue", "Recovery", "Supercompensation"];
  for (let i = 0; i < want.length; i++) {
    for (let guard = 0; guard < 5; guard++) {
      const texts = await page.locator("[data-order-item]").allInnerTexts();
      const j = texts.findIndex((t) => t.includes(want[i]));
      if (j === i) break;
      await page.locator("[data-order-item]").nth(j).getByRole("button", { name: "Move up" }).click();
    }
  }
  await next();
  await expect(page.locator("[data-question-type=matching]")).toBeVisible();
  await page.locator("[data-match]").nth(0).selectOption({ label: "Effort" });
  await page.locator("[data-match]").nth(1).selectOption({ label: "Bar speed" });
  await next();
  await expect(page.locator("[data-question-type=essay]")).toBeVisible();
  await page.locator("[data-answer-input]").fill("Performance rises above baseline after recovery. The next session should land in that window.");
  await expect(page.locator("[data-exam-next]")).toHaveText("Finish and submit");
  await next();

  await expect(page.locator("[data-exam-result=review]")).toBeVisible();
  for (const id of await page.locator("[data-result-question]").evaluateAll((els) => els.map((e) => e.getAttribute("data-status")))) {
    expect(["correct", "pending"]).toContain(id);
  }
  await page.reload();
  await expect(page.locator("[data-exam-review]")).toBeVisible();

  // the admin grades the essay
  const admin = await (await browser.newContext()).newPage();
  await adminLogin(admin);
  await expect(admin.locator("[data-nav-reviews]")).toContainText("1");
  await admin.goto("/admin/reviews");
  await admin.locator("[data-review]").first().click();
  await expect(admin.locator("[data-review-form]")).toContainText("next session should land");
  await admin.locator("input[name^=points_]").fill("2");
  await admin.locator("[data-finish-review]").click();
  await expect(admin).toHaveURL(/\/admin\/reviews$/);
  await expect(admin.getByText("Nothing waiting for review.")).toBeVisible();

  // the student sees the pass and the certificate
  await page.reload();
  await expect(page.locator("[data-exam-done]")).toContainText("100%");
  await expect(page.locator("[data-cert-banner]")).toBeVisible();
  await page.locator("[data-cert-banner] a").click();
  await expect(page.locator("[data-certificate]")).toBeVisible();
  await expect(page.locator("[data-student]")).toHaveText(student.name);
  await expect(page.locator("[data-signature]")).toContainText("Kamal Elazab");
  certCode = (await page.locator("[data-code]").innerText()).trim();
  expect(certCode).toMatch(/^PP-[A-Z0-9]{4}-[A-Z0-9]{4}$/);

  await page.goto("/en/account");
  await expect(page.locator(`[data-my-certificate="${certCode}"]`)).toBeVisible();

  const anon = await (await browser.newContext()).newPage();
  await anon.goto(`/ar/certificates/${certCode}`);
  // certificates are English-only, even on the Arabic site
  await expect(anon.locator("[data-course-title]")).toHaveText("E2E Exam Course");
  await expect(anon.locator("[data-certificate]")).toContainText("Certificate");
  await expect(anon.locator("[data-signature]")).toContainText("Kamal Elazab");
  await anon.goto(`/en/certificates?code=${certCode.toLowerCase()}`);
  await expect(anon).toHaveURL(new RegExp(`/en/certificates/${certCode}$`));
  await anon.goto("/en/certificates?code=PP-NOPE-NOPE");
  await expect(anon.locator("[data-not-found]")).toBeVisible();
  const missing = await anon.goto("/en/certificates/PP-NOPE-NOPE");
  expect(missing?.status()).toBe(404);
});

test("a passed exam cannot be taken again", async ({ page }) => {
  await page.goto("/en/account");
  await page.getByLabel("Email").fill(student.email);
  await page.getByLabel("Password").fill(student.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "My courses" })).toBeVisible();
  await page.goto(`/en/learn/${slug}`);
  await page.getByRole("link", { name: /Final exam/ }).click();
  await expect(page.locator("[data-exam-done]")).toBeVisible();
  await expect(page.locator("[data-exam-start]")).toHaveCount(0);
});
