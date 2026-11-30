// @vitest-environment node
import { test, expect, describe } from "vitest";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import common from "@/content/foods/common.json";
import { foodCount, libraryFood, searchFoods } from "@/lib/foods";
import { dailyAverages, kcalFromMacros, macrosFor, parseMeals, parseTargets, progress, shiftDay, suggestTargets, sumMacros } from "@/lib/nutrition";

process.env.PEAK_DB_URL = "file:" + join(mkdtempSync(join(tmpdir(), "peak-food-")), "test.db").replace(/\\/g, "/");
const nrepo = await import("@/lib/nutrition-repo");

describe("food database", () => {
  test("holds the USDA foods with per-100 g values, without pork or alcohol", () => {
    expect(foodCount()).toBeGreaterThan(6000);
    const egg = libraryFood("u171287")!;
    expect(egg).toMatchObject({ kcal: 143, protein: 12.6, nameAr: "بيض" });
    expect(egg.portions[0]).toEqual({ label: "1 large", grams: 50 });
    expect(searchFoods("pork chop")).toHaveLength(0);
    expect(searchFoods("beer")).toHaveLength(0);
  });
  test("every Arabic name points to a real food", () => {
    for (const id of Object.keys(common).filter((k) => !k.startsWith("_"))) expect(libraryFood(id), id).toBeTruthy();
  });
  test("searches in English and in Arabic, everyday foods first", () => {
    expect(searchFoods("chicken breast roasted")[0].name).toMatch(/breast/i);
    expect(searchFoods("بيض")[0].id).toBe("u171287");
    expect(searchFoods("فول")[0].id).toBe("u173753");
    // loose Arabic spelling: ة/ه and أ/ا
    expect(searchFoods("طحينه")[0].id).toBe("u170189");
    expect(searchFoods("banana")[0].id).toBe("u173944");
  });
});

describe("targets", () => {
  test("Mifflin-St Jeor with activity and goal, protein by body weight", () => {
    // 80 kg, 180 cm, 30 y man: BMR 1780; x1.55 = 2759 -> fat loss x0.8 = 2207 -> 2210
    const t = suggestTargets({ sex: "male", age: 30, heightCm: 180, weightKg: 80, activity: "moderate", goal: "lose" });
    expect(t.kcal).toBe(2210);
    expect(t.protein).toBe(160);
    expect(t.fat).toBe(61);
    expect(Math.abs(kcalFromMacros(t) - t.kcal)).toBeLessThan(10);
    const w = suggestTargets({ sex: "female", age: 30, heightCm: 165, weightKg: 60, activity: "moderate", goal: "maintain" });
    expect(w.kcal).toBe(Math.round(((10 * 60 + 6.25 * 165 - 150 - 161) * 1.55) / 10) * 10);
  });
  test("the coach's numbers are checked", () => {
    const get = (o: Record<string, string>) => (k: string) => o[k];
    expect(parseTargets(get({ kcal: "500" }))).toBeNull();
    expect(parseTargets(get({ kcal: "2400", protein: "180", carbs: "250", fat: "70", fiber: "30", waterL: "2.8" }))).toEqual({ kcal: 2400, protein: 180, carbs: 250, fat: 70, fiber: 30, waterL: 2.8 });
  });
});

describe("meals and log", () => {
  test("macros scale by grams and add up", () => {
    const egg = libraryFood("u171287")!;
    const two = macrosFor(egg, 100);
    expect(two).toEqual({ kcal: 143, protein: 12.6, carbs: 0.7, fat: 9.5, fiber: 0 });
    expect(sumMacros([two, two]).protein).toBe(25.2);
  });
  test("meal plans keep only known foods", () => {
    const meals = parseMeals([{ key: "m1", name: "Breakfast", time: "08:00", items: [{ foodId: "u171287", grams: 100 }, { foodId: "nope", grams: 5 }] }, { name: "", items: "x" }], (id) => id === "u171287");
    expect(meals).toHaveLength(2);
    expect(meals[0].items).toHaveLength(1);
    expect(meals[0].time).toBe("08:00");
    expect(meals[1].name).toBe("Meal 2");
  });
  test("days, progress and averages over logged days only", () => {
    expect(shiftDay("2026-03-01", -1)).toBe("2026-02-28");
    expect(progress({ kcal: 1000, protein: 75, carbs: 0, fat: 0, fiber: 0 }, { kcal: 2000, protein: 150, carbs: 0, fat: 0, fiber: 0, waterL: 0 })).toMatchObject({ kcal: 50, protein: 50, carbs: 0 });
    const a = dailyAverages([
      { day: "2026-03-01", kcal: 1000, protein: 50, carbs: 100, fat: 30, fiber: 5 },
      { day: "2026-03-01", kcal: 1000, protein: 50, carbs: 100, fat: 30, fiber: 5 },
      { day: "2026-03-03", kcal: 1000, protein: 50, carbs: 100, fat: 30, fiber: 5 },
    ]);
    expect(a).toEqual({ days: 2, avg: { kcal: 1500, protein: 75, carbs: 150, fat: 45, fiber: 7.5 } });
  });
});

describe("storage", () => {
  test("coach foods are searchable, plans save, and logs stay with their client", async () => {
    const koshari = await nrepo.createCustomFood(7, { name: "Koshari", nameAr: "كشري", kcal: 150, protein: 5, carbs: 28, fat: 2.5, fiber: 3, portions: [{ label: "1 plate", grams: 400 }] });
    expect(koshari.id).toMatch(/^f\d+$/);
    expect(searchFoods("كشري", { extra: await nrepo.listCustomFoods(7) })[0].id).toBe(koshari.id);
    expect(await nrepo.listCustomFoods(8)).toHaveLength(0);
    expect((await nrepo.knownFoodIds(8))(koshari.id)).toBe(false);
    expect((await nrepo.knownFoodIds(7))(koshari.id)).toBe(true);

    await nrepo.saveNutritionPlan(21, 7, { targets: { kcal: 2000, protein: 150, carbs: 200, fat: 60, fiber: 28, waterL: 2.5 }, meals: [{ key: "m1", name: "Lunch", time: "", notes: "", items: [{ key: "i1", foodId: koshari.id, grams: 400, portion: "1 plate" }] }], notes: "Drink water" });
    const plan = await nrepo.getNutritionPlan(21);
    expect(plan?.targets?.kcal).toBe(2000);
    expect(plan?.meals[0].items[0].foodId).toBe(koshari.id);

    await nrepo.addFoodLogs(21, [{ day: "2026-03-01", meal: "lunch", foodId: koshari.id, name: "Koshari", grams: 400, ...macrosFor(koshari, 400) }]);
    await nrepo.addFoodLogs(22, [{ day: "2026-03-01", meal: "breakfast", foodId: "u171287", name: "Egg", grams: 100, ...macrosFor(libraryFood("u171287")!, 100) }]);
    const mine = await nrepo.listFoodLogs(21, "2026-03-01", "2026-03-01");
    expect(mine).toHaveLength(1);
    expect(mine[0].kcal).toBe(600);
    await nrepo.deleteFoodLog(22, mine[0].id); // another client cannot delete it
    expect(await nrepo.listFoodLogs(21, "2026-03-01", "2026-03-01")).toHaveLength(1);
    await nrepo.deleteFoodLog(21, mine[0].id);
    expect(await nrepo.listFoodLogs(21, "2026-03-01", "2026-03-01")).toHaveLength(0);
  });
});
