import { test, expect, type Browser, type Page } from "@playwright/test";
import { adminCreds } from "./env";

test.describe.configure({ mode: "serial" });

const stamp = Date.now();
const coachEmail = `coach-${stamp}@example.com`;
const clientEmail = `client-${stamp}@example.com`;
let invitePath = "";
let coach: Page;
let client: Page;

async function signUp(browser: Browser, name: string, email: string): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  await page.goto("/en/account");
  await page.getByRole("tab", { name: "Create account" }).click();
  await page.getByLabel("Name").fill(name);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Phone number").fill("+20 100 555 0101");
  await page.getByLabel("Job title").fill("Engineer");
  await page.getByLabel("Password").fill("coach-pass-1234");
  await page.locator("[data-consent]").check();
  await page.getByRole("button", { name: "Create account" }).last().click();
  await expect(page.getByRole("heading", { name: "My courses" })).toBeVisible();
  return page;
}

test("a coach applies and the admin approves them", async ({ browser }) => {
  coach = await signUp(browser, "Mona Coach", coachEmail);
  await coach.goto("/en/coach");
  await expect(coach).toHaveURL(/\/en\/coaching$/); // not a coach yet

  await coach.goto("/en/coaching/coach-apply");
  await coach.locator("[data-coach-submit]").click();
  await coach.locator("[data-coach-apply] input[name=specialty]").fill("Strength and fat loss");
  await coach.locator("[data-coach-apply] input[name=city]").fill("Cairo");
  await coach.locator("[data-coach-consent]").check();
  await coach.locator("[data-coach-submit]").click();
  await expect(coach.locator("[data-coach-applied]")).toBeVisible();

  const admin = await (await browser.newContext()).newPage();
  const { email, password } = adminCreds();
  await admin.goto("/admin/login");
  await admin.getByLabel("Email").fill(email);
  await admin.getByLabel("Password").fill(password);
  await admin.getByRole("button", { name: "Sign in" }).click();
  await expect(admin.getByRole("heading", { name: "Courses" })).toBeVisible();
  await admin.goto("/admin/coaches");
  await admin.locator(`[data-coach="${coachEmail}"] [data-approve-coach]`).click();
  await expect(admin.locator(`[data-coach="${coachEmail}"]`)).toContainText("approved");

  await coach.goto("/en/coach");
  await expect(coach.locator("[data-coach-home]")).toBeVisible();
  await expect(coach.locator("[data-no-clients]")).toBeVisible();
  invitePath = new URL((await coach.locator("[data-invite-url]").textContent())!.trim()).pathname;
  expect(invitePath).toMatch(/^\/en\/coaching\/join\/[A-Za-z0-9]+$/);
});

test("the coach builds a program from a template and adds an exercise from the library", async () => {
  await coach.goto("/en/coach");
  await coach.locator("[data-new-program] select").selectOption("full-body-3");
  await coach.locator("[data-new-program] button").click();
  await expect(coach.locator("[data-builder]")).toBeVisible();
  await expect(coach.locator("[data-day]")).toHaveCount(3);
  const firstDay = coach.locator("[data-day]").first();
  const before = await firstDay.locator("[data-item]").count();

  await firstDay.locator("[data-add-exercise]").click();
  await coach.locator("[data-picker-search]").fill("push-up");
  const hit = coach.locator("[data-pick]").first();
  await expect(hit).toBeVisible();
  await hit.click();
  await coach.getByRole("dialog").getByRole("button", { name: "Close", exact: true }).click();
  await expect(firstDay.locator("[data-item]")).toHaveCount(before + 1);
  await expect(coach.locator("[data-save-state]")).toContainText("Unsaved");

  await coach.locator("[data-program-name]").fill(`Mona full body ${stamp}`);
  await coach.locator("[data-save-program]").click();
  await expect(coach.locator("[data-save-state]")).toContainText("Saved");
  await coach.reload();
  await expect(coach.locator("[data-program-name]")).toHaveValue(`Mona full body ${stamp}`);
  await expect(coach.locator("[data-day]").first().locator("[data-item]")).toHaveCount(before + 1);
});

test("a client joins by invite, answers the intake and waits for a program", async ({ browser }) => {
  client = await signUp(browser, "Sara Client", clientEmail);
  await client.goto(invitePath);
  await expect(client.locator("[data-invite]")).toContainText("Mona Coach");
  await client.locator("[data-join-coach]").click();
  await expect(client.locator("[data-intake-form]")).toBeVisible();

  const f = client.locator("[data-intake-form]");
  await f.locator("select[name=goal]").selectOption("strength");
  await f.locator("select[name=level]").selectOption("1-3");
  await f.locator("input[name=kit][value=gym]").check();
  await f.locator("input[name=age]").fill("29");
  for (const radio of await f.locator("input[type=radio][value=no]").all()) await radio.check();
  await f.locator("input[name=health_joints][value=yes]").check();
  await f.locator("[data-intake-consent]").check();
  await f.locator("[data-intake-save]").click();
  await expect(client).toHaveURL(/\/en\/train\?welcome=1/);
  await expect(client.locator("[data-welcome]")).toContainText("Mona Coach");
  await expect(client.locator("[data-waiting]")).toBeVisible();
});

test("the coach sees the client, with the health flag, and assigns the program", async () => {
  await coach.goto("/en/coach");
  const row = coach.locator(`[data-client-row="${clientEmail}"]`);
  await expect(row).toContainText("Needs a program");
  await expect(row).toContainText("Health");
  const flagged = coach.locator("[data-attention-row]").first();
  await expect(flagged.locator("[data-reason=health]")).toBeVisible();
  await expect(flagged.locator("[data-reason=program]")).toBeVisible();
  await row.click();
  await expect(coach.locator("[data-health-flag]")).toContainText("bone or joint");
  await coach.locator("[data-assign-form] select").selectOption({ label: `Mona full body ${stamp}` });
  await coach.locator("[data-assign]").click();
  await expect(coach.locator("[data-assigned]")).toBeVisible();
  await expect(coach.locator("[data-active-program]")).toHaveText(`Mona full body ${stamp}`);
});

async function logFirstSet(load: string, reps: string) {
  await client.goto("/en/train");
  await client.locator("[data-train-day]").first().click();
  await expect(client.locator("[data-player]")).toBeVisible();
  const discard = client.getByRole("button", { name: "Start fresh" });
  if (await discard.isVisible()) await discard.click();
  const firstRow = client.locator("[data-player-item]").first().locator("tbody tr").first();
  await firstRow.locator("[data-input=load]").fill(load);
  await firstRow.locator("[data-input=reps]").fill(reps);
  await firstRow.locator("[data-done]").click();
  await expect(client.locator("[data-rest]")).toBeVisible();
  await client.locator("[data-finish]").click();
  await expect(client.locator("[data-workout-done]")).toBeVisible();
}

test("the client logs workouts with a rest timer and gets a personal record", async () => {
  await client.goto("/en/train");
  await expect(client.locator("[data-program-name]")).toHaveText(`Mona full body ${stamp}`);

  await logFirstSet("50", "5");
  await expect(client.locator("[data-workout-done]")).toContainText("No new records");

  // the next time, last time's numbers are shown and a heavier set is a record
  await client.goto("/en/train");
  await client.locator("[data-train-day]").first().click();
  await expect(client.locator("[data-player-item]").first().locator("tbody tr").first()).toContainText("50×5");
  await logFirstSet("60", "5");
  await expect(client.locator("[data-records]")).toContainText("heaviest load 60 kg (was 50)");

  await client.goto("/en/train/history");
  await expect(client.locator("[data-bests]")).toContainText("60 kg");
  await expect(client.locator("[data-history-item]")).toHaveCount(2);
});

test("the coach sees the logged sets, and another coach's client stays private", async ({ browser }) => {
  await coach.goto("/en/coach");
  await coach.locator(`[data-client-row="${clientEmail}"]`).click();
  await expect(coach.locator("[data-client-workouts]")).toContainText("60×5");

  // a plain user cannot open the coach pages or the exercise search
  const stranger = await signUp(browser, "Stranger", `stranger-${stamp}@example.com`);
  const clientUrl = coach.url().replace(/^https?:\/\/[^/]+/, "");
  await stranger.goto(clientUrl);
  await expect(stranger).toHaveURL(/\/en\/coaching$/);
  const res = await stranger.request.get("/api/coach/exercises?q=squat");
  expect(res.status()).toBe(403);
});

test("the coach adds a local food, sets targets with the calculator and writes a meal", async () => {
  await coach.goto("/en/coach/foods");
  const f = coach.locator("[data-custom-food]");
  await f.locator("input[name=name]").fill(`Koshari ${stamp}`);
  await f.locator("input[name=nameAr]").fill("كشري");
  for (const [k, v] of [["kcal", "150"], ["protein", "5"], ["carbs", "28"], ["fat", "2.5"], ["fiber", "3"]]) await f.locator(`[data-food-value=${k}]`).fill(v);
  await f.locator("input[name=portionLabel]").fill("1 plate");
  await f.locator("input[name=portionGrams]").fill("400");
  await f.getByRole("button", { name: "Add food" }).click();
  await expect(coach.locator(`[data-custom-food-row="Koshari ${stamp}"]`)).toBeVisible();

  await coach.goto("/en/coach");
  await coach.locator(`[data-client-row="${clientEmail}"]`).click();
  await expect(coach.locator("[data-client-nutrition-summary]")).toContainText("No daily targets yet");
  await coach.locator("[data-open-nutrition]").click();
  await expect(coach.locator("[data-nutrition-editor]")).toBeVisible();
  await expect(coach.locator("[data-calc=age]")).toHaveValue("29"); // from the intake
  await coach.locator("[data-calc=heightCm]").fill("170");
  await coach.locator("[data-calc=weightKg]").fill("65");
  await coach.locator("[data-calc=sex]").selectOption("female");
  await coach.locator("[data-suggest]").click();
  const kcal = Number(await coach.locator("[data-target=kcal]").inputValue());
  expect(kcal).toBeGreaterThan(1500);
  expect(kcal).toBeLessThan(2600);

  await coach.locator("[data-add-meal]").click();
  await coach.locator("[data-meal-name]").fill("Breakfast");
  await coach.locator("[data-add-food]").click();
  await coach.locator("[data-food-search]").fill("egg whole raw fresh");
  await coach.locator('[data-food="u171287"]').click();
  await expect(coach.locator('[data-plan-item="u171287"] [data-grams]')).toHaveValue("50");
  await coach.locator("[data-add-food]").click();
  await coach.locator("[data-food-search]").fill("كشري");
  await coach.locator("[data-food]").first().click();
  await expect(coach.locator("[data-meal-total]")).toContainText("672 kcal"); // 71.5 + 600, rounded per item
  await coach.locator("[data-nutrition-notes]").fill("Two litres of water a day.");
  await coach.locator("[data-save-nutrition]").click();
  await expect(coach.locator("[data-save-state]")).toContainText("Saved");
  await coach.reload();
  await expect(coach.locator("[data-target=kcal]")).toHaveValue(String(kcal));
  await expect(coach.locator("[data-plan-item]")).toHaveCount(2);
});

test("the client logs food three ways and sees the day's totals", async () => {
  await client.goto("/en/train");
  await client.locator("[data-nutrition-card]").click();
  await expect(client.locator("[data-nutrition-page]")).toBeVisible();
  await expect(client.locator("[data-bar=kcal]")).toContainText("0 /");
  await expect(client.locator("[data-meal-plan]")).toContainText("Two litres of water a day.");

  // from the database, by portion
  await client.locator("[data-open-food-search]").click();
  await client.locator("[data-food-search]").fill("banana");
  await client.locator('[data-food="u173944"]').click();
  await client.locator("[data-portion]").selectOption({ index: 0 });
  await client.locator("[data-qty]").fill("2");
  await client.locator("[data-log-meal]").selectOption("snacks");
  await expect(client.locator("[data-preview]")).toContainText("kcal");
  await client.locator("[data-log-food]").click();
  await expect(client.locator("[data-food-added]")).toBeVisible();
  await expect(client.locator('[data-log-group=snacks] [data-log-entry="u173944"]')).toBeVisible();

  // a quick entry for food that is not in the list
  await client.locator("[data-open-quick]").click();
  await client.locator("[data-quick-form] input[name=name]").fill("Fiteer");
  await client.locator("[data-quick-form] [data-log-meal]").selectOption("lunch");
  await client.locator("[data-quick=kcal]").fill("450");
  await client.locator("[data-quick=protein]").fill("9");
  await client.locator("[data-log-quick]").click();
  await expect(client.locator('[data-log-group=lunch] [data-log-entry="quick"]')).toContainText("450 kcal");

  // the coach's whole meal in one tap
  await client.locator("[data-plan-meal] select[name=meal]").selectOption("breakfast");
  await client.locator("[data-log-plan-meal]").click();
  await expect(client.locator("[data-log-group=breakfast] [data-log-entry]")).toHaveCount(2);

  // remove the quick entry; the totals follow
  await client.locator('[data-log-entry="quick"] [data-remove-entry]').click();
  await expect(client.locator('[data-log-entry="quick"]')).toHaveCount(0);
  await expect(client.locator("[data-log-entry]")).toHaveCount(3);
  await expect(client.locator("[data-week-average]")).toContainText("logged 1 day,");

  // Arabic search finds everyday foods
  await client.goto("/ar/train/nutrition");
  await client.locator("[data-open-food-search]").click();
  await client.locator("[data-food-search]").fill("فول");
  await expect(client.locator("[data-food]").first()).toContainText("فول مدمس");
});

test("the coach sees the client's food log, and strangers cannot search foods", async ({ browser }) => {
  await coach.goto("/en/coach");
  await coach.locator(`[data-client-row="${clientEmail}"]`).click();
  await expect(coach.locator("[data-client-nutrition-summary]")).toContainText("Logged 1 of the last 7 days");
  await coach.locator("[data-open-nutrition]").click();
  await expect(coach.locator("[data-week-log] tbody tr").first()).toContainText("/");

  const stranger = await (await browser.newContext()).newPage();
  expect((await stranger.request.get("/api/foods?q=egg")).status()).toBe(403);
});

let photoId = "";

test("the client sends a weekly check-in with a private photo", async () => {
  const sharp = (await import("sharp")).default;
  const jpeg = await sharp({ create: { width: 900, height: 1200, channels: 3, background: "#5a6b7c" } }).jpeg().toBuffer();

  await client.goto("/en/train");
  await expect(client.locator("[data-checkin-due]")).toBeVisible();
  await client.locator("[data-checkin-card]").click();
  const f = client.locator("[data-checkin-form]");
  await f.locator("[data-field=weightKg]").fill("400");
  await f.locator("[data-send-checkin]").click();
  await expect(client.locator("[data-checkin-error]")).toContainText("between 25 and 350");

  await f.locator("[data-field=weightKg]").fill("64.5");
  await f.locator("[data-field=waistCm]").fill("72");
  await f.locator("[data-field=sleepHours]").fill("7");
  await f.locator("label:has([data-energy='4'])").click();
  await f.locator("[data-field=notes]").fill("Knees felt better this week.");
  await f.locator("[data-photo=front]").setInputFiles({ name: "front.jpg", mimeType: "image/jpeg", buffer: jpeg });
  await f.locator("[data-send-checkin]").click();
  await expect(client.locator("[data-checkin-sent]")).toBeVisible();
  const card = client.locator("[data-checkin]").first();
  await expect(card).toContainText("64.5 kg");
  await expect(card).toContainText("Knees felt better");
  photoId = (await card.locator("[data-checkin-photo]").getAttribute("data-checkin-photo"))!;
  const res = await client.request.get(`/api/checkins/photo/${photoId}`);
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toBe("image/webp");
  expect(res.headers()["cache-control"]).toContain("no-store");

  await client.goto("/en/train");
  await expect(client.locator("[data-checkin-due]")).toHaveCount(0);
});

test("only the client and their coach can see the photo; the coach replies", async ({ browser }) => {
  const anon = await (await browser.newContext()).newPage();
  expect((await anon.request.get(`/api/checkins/photo/${photoId}`)).status()).toBe(404);
  expect((await anon.request.get(`/api/media/${photoId}`)).status()).toBe(403);
  const stranger = await signUp(browser, "Curious", `curious-${stamp}@example.com`);
  expect((await stranger.request.get(`/api/checkins/photo/${photoId}`)).status()).toBe(404);
  expect((await stranger.request.delete(`/api/checkins/photo/${photoId}`)).status()).toBe(404);
  expect((await coach.request.get(`/api/checkins/photo/${photoId}`)).status()).toBe(200);

  await coach.goto("/en/coach");
  await expect(coach.locator(`[data-client-row="${clientEmail}"] [data-new-checkin]`)).toBeVisible();
  await coach.locator(`[data-client-row="${clientEmail}"]`).click();
  await expect(coach.locator("[data-client-checkin-summary]")).toContainText("Waiting for your reply");
  await coach.locator("[data-open-checkins]").click();
  await coach.locator("[data-reply-form] textarea").fill("Great week. Keep the knee warm-up before squats.");
  await coach.locator("[data-send-reply]").click();
  await expect(coach.locator("[data-reply-saved]")).toBeVisible();
  await expect(coach.locator("[data-reply]")).toContainText("knee warm-up");
  await coach.goto("/en/coach");
  await expect(coach.locator(`[data-client-row="${clientEmail}"] [data-new-checkin]`)).toHaveCount(0);

  await client.goto("/en/train/checkin");
  await expect(client.locator("[data-reply]")).toContainText("knee warm-up");
});

test("the client deletes their photo for good", async () => {
  await client.goto("/en/train/checkin");
  client.once("dialog", (d) => d.accept());
  await client.locator(`[data-checkin-photo="${photoId}"] [data-delete-photo]`).click();
  await expect(client.locator(`[data-checkin-photo="${photoId}"]`)).toHaveCount(0);
  expect((await coach.request.get(`/api/checkins/photo/${photoId}`)).status()).toBe(404);
  await expect(client.locator("[data-checkin]").first()).toContainText("64.5 kg"); // the numbers stay
});

test("load suggestions follow last time's sets, and the coach can switch them off", async () => {
  await client.goto("/en/train");
  await client.locator("[data-train-day]").first().click();
  const first = client.locator("[data-player-item]").first();
  // last time: one set of 60 kg x 5 out of 3 planned, so stay at 60 kg
  await expect(first.locator("[data-suggest=same]")).toContainText("60 kg");
  await expect(first.locator("tbody tr").nth(1).locator("[data-input=load]")).toHaveValue("60");

  await coach.goto("/en/coach");
  await coach.locator(`[data-client-row="${clientEmail}"]`).click();
  await coach.locator("[data-active-program]").click();
  await coach.locator("[data-progression]").uncheck();
  await coach.locator("[data-save-program]").click();
  await expect(coach.locator("[data-save-state]")).toContainText("Saved");
  await client.reload();
  await expect(client.locator("[data-suggest]")).toHaveCount(0);
});

test("the client sees this week's score; the coach's list is clear when everyone is on track", async () => {
  await client.goto("/en/train");
  const score = client.locator("[data-week-score]");
  await expect(score.locator("[data-score=workouts]")).toContainText("2/3");
  await expect(score.locator("[data-score=checkin]")).toContainText("✓");
  await expect(score.locator("[data-streak]")).toContainText("Do every workout");

  await coach.goto("/en/coach");
  await expect(coach.locator("[data-all-good]")).toBeVisible();
});

test("the admin adds a coaching package with a discount and visitors can request it", async ({ browser }) => {
  const admin = await (await browser.newContext()).newPage();
  const { email, password } = adminCreds();
  await admin.goto("/admin/login");
  await admin.getByLabel("Email").fill(email);
  await admin.getByLabel("Password").fill(password);
  await admin.getByRole("button", { name: "Sign in" }).click();
  await expect(admin.getByRole("heading", { name: "Courses" })).toBeVisible();
  await admin.goto("/admin/content/packages");
  await admin.locator("[data-add-item]").click();
  const item = admin.locator("[data-item]").last();
  await item.locator("[data-field=title] [data-lang=en]").fill(`Monthly coaching ${stamp}`);
  await item.locator("[data-field=open] input").check();
  await item.locator("[data-field=featured] input").check();
  await item.locator("[data-field=includes] [data-lang=en]").fill("Training program\nNutrition plan\nWeekly check-ins");
  await item.locator("[data-field=priceEgp] input").fill("1500");
  await item.locator("[data-field=discountPercent] input").fill("20");
  await admin.locator("[data-save-collection]").click();
  await expect(admin.locator("[data-save-status]")).toContainText("Saved");

  const visitor = await (await browser.newContext()).newPage();
  await visitor.goto("/en/coaching");
  const card = visitor.locator("[data-package]").filter({ hasText: `Monthly coaching ${stamp}` });
  await expect(card).toContainText("Most popular");
  await expect(card.locator("[data-discount-badge=\"20\"]")).toBeVisible();
  await expect(card).toContainText("1,200");
  await expect(card).toContainText("Weekly check-ins");
  await card.locator("[data-request-package]").click();
  await expect(visitor.locator("textarea[name=message]")).toHaveValue(`I would like the Monthly coaching ${stamp} coaching package.`);
});

// a few bytes are enough for upload and access checks; the browser does not need to decode them
const clip = { name: "demo.mp4", mimeType: "video/mp4", buffer: Buffer.alloc(4096, 1) };

test("the coach uploads a demo clip; their client sees it in the workout, strangers cannot open it", async ({ browser }) => {
  await coach.goto("/en/coach/exercises?q=barbell+full+squat");
  const row = coach.locator("[data-library-results] li").filter({ hasText: /^Barbell Full Squat/i }).first();
  await row.locator("summary").click();
  await row.locator("[data-video-input]").setInputFiles(clip);
  await expect(row.locator("[data-video-upload-msg]")).toContainText("Demo clip saved");
  await expect(row.locator("[data-demo] video")).toBeVisible();
  const src = (await row.locator("[data-demo] video").getAttribute("src"))!;
  expect(src).toMatch(/^\/api\/media\/\d+$/);

  await client.goto("/en/train");
  await client.locator("[data-train-day]").first().click();
  const first = client.locator("[data-player-item]").first();
  await first.locator("summary").click();
  await expect(first.locator("[data-demo] video")).toHaveAttribute("src", src);
  expect((await client.request.get(src)).status()).toBe(200);

  const stranger = await (await browser.newContext()).newPage();
  expect((await stranger.request.get(src)).status()).toBe(403);
});

test("the client adds a private form-check video; the coach can watch it and the client can delete it", async ({ browser }) => {
  await client.goto("/en/train/checkin");
  await client.locator("[data-form-check] [data-video-input]").setInputFiles({ ...clip, name: "squat-side.mov", mimeType: "video/quicktime" });
  await expect(client.locator("[data-form-check] [data-video-upload-msg]")).toContainText("Video added");
  const video = client.locator("[data-checkin-video]").first();
  await expect(video).toBeVisible();
  const id = (await video.getAttribute("data-checkin-video"))!;

  // wrong type is refused before upload
  await client.locator("[data-form-check] [data-video-input]").setInputFiles({ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("x") });
  await expect(client.locator("[data-form-check] [data-video-upload-msg]")).toContainText("MP4");

  expect((await coach.request.get(`/api/media/${id}`)).status()).toBe(200);
  const stranger = await (await browser.newContext()).newPage();
  expect((await stranger.request.get(`/api/media/${id}`)).status()).toBe(403);

  client.once("dialog", (d) => d.accept());
  await video.locator("[data-delete-video]").click();
  await expect(client.locator(`[data-checkin-video="${id}"]`)).toHaveCount(0);
  expect((await coach.request.get(`/api/media/${id}`)).status()).toBe(404);
});
