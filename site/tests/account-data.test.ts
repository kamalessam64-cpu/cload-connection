// @vitest-environment node
import { test, expect } from "vitest";
import { existsSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";

const dir = mkdtempSync(join(tmpdir(), "peak-delete-"));
process.env.PEAK_DB_URL = "file:" + join(dir, "test.db").replace(/\\/g, "/");
process.env.UPLOAD_DIR = join(dir, "uploads");
const repo = await import("@/lib/repo");
const coaching = await import("@/lib/coaching-repo");
const checkins = await import("@/lib/checkins-repo");
const nutrition = await import("@/lib/nutrition-repo");
const { storePrivatePhoto } = await import("@/lib/photos");
const { deleteAccount, exportUserData } = await import("@/lib/account-data");
const { hashPassword } = await import("@/lib/auth-core");

const make = async (email: string, role: "admin" | "coach" | "student") => repo.createUser({ email, name: email.split("@")[0], passwordHash: await hashPassword("password-123"), role });

test("a client's download holds their data without the password, and deleting removes it all, files included", async () => {
  const admin = await make("head@example.com", "admin");
  const client = await make("client@example.com", "student");
  await coaching.linkClient(client.id, admin.id);
  await coaching.saveIntake(client.id, { goal: "strength", goalDetails: "", level: "new", daysPerWeek: 3, minutes: 60, kit: ["gym"], sport: "", injuries: "", health: { heart: false, chestPain: false, dizzy: false, bloodPressure: false, joints: false, pregnant: false, other: false }, notes: "" }, false);
  await nutrition.addFoodLogs(client.id, [{ day: "2026-10-20", meal: "lunch", foodId: "quick", name: "Fiteer", grams: 0, kcal: 450, protein: 9, carbs: 50, fat: 20, fiber: 0 }]);
  const jpeg = await sharp({ create: { width: 200, height: 300, channels: 3, background: "#777" } }).jpeg().toBuffer();
  const photo = (await storePrivatePhoto(new Uint8Array(jpeg), client.id, "front"))!;
  await checkins.saveCheckin(client.id, "2026-10-19", { weightKg: 70, notes: "" }, [{ mediaId: photo.mediaId, pose: "front" }]);
  const file = join(process.env.UPLOAD_DIR!, (await repo.getMedia(photo.mediaId))!.storageKey);
  expect(existsSync(file)).toBe(true);

  const data = await exportUserData(client.id);
  expect(JSON.stringify(data)).not.toContain("scrypt$");
  expect(Object.keys(data)).toEqual(expect.arrayContaining(["account", "intakes", "food_logs", "checkins", "coach_clients", "uploads"]));

  expect(await deleteAccount(client.id)).toEqual({ ok: true, filesRemoved: 1 });
  expect(await repo.getUserById(client.id)).toBeUndefined();
  expect(await coaching.getIntake(client.id)).toBeUndefined();
  expect(await checkins.listCheckins(client.id)).toEqual([]);
  expect(await nutrition.listFoodLogs(client.id, "2026-10-01", "2026-10-31")).toEqual([]);
  expect(await repo.getMedia(photo.mediaId)).toBeUndefined();
  expect(existsSync(file)).toBe(false);

  expect(await deleteAccount(admin.id)).toEqual({ ok: false, reason: "admin" });
});

test("when a coach leaves, their clients, client programs and own exercises move to the head coach", async () => {
  const head = (await repo.getUserByEmail("head@example.com"))!;
  const coach = await make("coach@example.com", "coach");
  const client = await make("athlete@example.com", "student");
  await coaching.linkClient(client.id, coach.id);
  const custom = await coaching.createCustomExercise(coach.id, { name: "sled push", bodyPart: "upper legs", equipment: "sled", target: "quads", steps: [], media: "" });
  const template = await coaching.createProgram({ coachId: coach.id, name: "Template", days: [] });
  const own = await coaching.createProgram({ coachId: coach.id, clientId: client.id, name: "For the athlete", days: [] });

  expect((await deleteAccount(coach.id)).ok).toBe(true);
  expect(await coaching.coachOf(client.id)).toMatchObject({ coachId: head.id });
  expect((await coaching.getProgram(own.id))?.coachId).toBe(head.id);
  expect(await coaching.getProgram(template.id)).toBeUndefined();
  expect((await coaching.exercisesById([custom.id])).get(custom.id)?.coachId).toBe(head.id);
});
