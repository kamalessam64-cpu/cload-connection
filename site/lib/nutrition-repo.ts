import type { Row } from "@libsql/client";
import { libraryFood, type Food } from "./foods";
import { asLogMeal, type FoodLogEntry, type Macros, type PlanMeal, type Targets } from "./nutrition";
import { run } from "./repo/shared";

/** Storage for coaching nutrition. Callers check the coach-client link (canCoach) before reading a client's data. */

const json = <T>(v: unknown, fallback: T): T => {
  try {
    return v == null ? fallback : (JSON.parse(String(v)) as T);
  } catch {
    return fallback;
  }
};

// ---------- coach foods ----------

const toFood = (r: Row): Food => ({
  id: `f${Number(r.id)}`,
  name: String(r.name),
  nameAr: String(r.name_ar) || undefined,
  category: "coach",
  kcal: Number(r.kcal),
  protein: Number(r.protein),
  carbs: Number(r.carbs),
  fat: Number(r.fat),
  fiber: Number(r.fiber),
  portions: json<{ label: string; grams: number }[]>(r.portions_json, []),
  coachId: Number(r.coach_id),
});

export async function createCustomFood(coachId: number, f: Omit<Food, "id" | "category" | "coachId">): Promise<Food> {
  const res = await run("INSERT INTO custom_foods (coach_id, name, name_ar, kcal, protein, carbs, fat, fiber, portions_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)", [
    coachId, f.name, f.nameAr ?? "", f.kcal, f.protein, f.carbs, f.fat, f.fiber, JSON.stringify(f.portions),
  ]);
  return toFood((await run("SELECT * FROM custom_foods WHERE id = ?", [Number(res.lastInsertRowid)])).rows[0]);
}

/** A coach's own foods (their clients search these too). Admins see all. */
export async function listCustomFoods(coachId: number | null): Promise<Food[]> {
  return (await run(`SELECT * FROM custom_foods ${coachId === null ? "" : "WHERE coach_id = ?"} ORDER BY name`, coachId === null ? [] : [coachId])).rows.map(toFood);
}

export async function deleteCustomFood(coachId: number | null, id: string) {
  const n = Number(id.slice(1));
  if (!/^f\d+$/.test(id)) return;
  if (coachId === null) await run("DELETE FROM custom_foods WHERE id = ?", [n]);
  else await run("DELETE FROM custom_foods WHERE id = ? AND coach_id = ?", [n, coachId]);
}

export async function foodsById(ids: string[]): Promise<Map<string, Food>> {
  const out = new Map<string, Food>();
  const custom = [...new Set(ids.filter((id) => /^f\d+$/.test(id)).map((id) => Number(id.slice(1))))];
  if (custom.length) for (const r of (await run(`SELECT * FROM custom_foods WHERE id IN (${custom.map(() => "?").join(",")})`, custom)).rows) out.set(`f${Number(r.id)}`, toFood(r));
  for (const id of ids) {
    const f = libraryFood(id);
    if (f) out.set(id, f);
  }
  return out;
}

/** Whether a food id exists for this coach: the USDA list or one of their own foods. */
export async function knownFoodIds(coachId: number | null): Promise<(id: string) => boolean> {
  const own = new Set((await listCustomFoods(coachId)).map((f) => f.id));
  return (id) => Boolean(libraryFood(id)) || own.has(id);
}

// ---------- plans ----------

export type NutritionPlan = { clientId: number; coachId: number; targets: Targets | null; meals: PlanMeal[]; notes: string; updatedAt: string };

export async function getNutritionPlan(clientId: number): Promise<NutritionPlan | undefined> {
  const r = (await run("SELECT * FROM nutrition_plans WHERE client_id = ?", [clientId])).rows[0];
  if (!r) return undefined;
  return { clientId, coachId: Number(r.coach_id), targets: json<Targets | null>(r.targets_json, null), meals: json<PlanMeal[]>(r.meals_json, []), notes: String(r.notes), updatedAt: String(r.updated_at) };
}

export async function saveNutritionPlan(clientId: number, coachId: number, p: { targets: Targets | null; meals: PlanMeal[]; notes: string }) {
  await run(
    `INSERT INTO nutrition_plans (client_id, coach_id, targets_json, meals_json, notes, updated_at) VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
     ON CONFLICT(client_id) DO UPDATE SET coach_id = excluded.coach_id, targets_json = excluded.targets_json, meals_json = excluded.meals_json, notes = excluded.notes, updated_at = CURRENT_TIMESTAMP`,
    [clientId, coachId, p.targets ? JSON.stringify(p.targets) : null, JSON.stringify(p.meals), p.notes],
  );
}

// ---------- food log ----------

const toEntry = (r: Row): FoodLogEntry => ({
  id: Number(r.id),
  day: String(r.day),
  meal: asLogMeal(r.meal),
  foodId: String(r.food_id),
  name: String(r.name),
  grams: Number(r.grams),
  kcal: Number(r.kcal),
  protein: Number(r.protein),
  carbs: Number(r.carbs),
  fat: Number(r.fat),
  fiber: Number(r.fiber),
});

/** Saves what was eaten with its values at the time, so later food edits do not change the history. */
export async function addFoodLogs(clientId: number, entries: (Macros & { day: string; meal: string; foodId: string; name: string; grams: number })[]) {
  for (const e of entries.slice(0, 30)) {
    await run("INSERT INTO food_logs (client_id, day, meal, food_id, name, grams, kcal, protein, carbs, fat, fiber) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", [
      clientId, e.day, asLogMeal(e.meal), e.foodId, e.name.slice(0, 200), e.grams, e.kcal, e.protein, e.carbs, e.fat, e.fiber,
    ]);
  }
}

export async function deleteFoodLog(clientId: number, id: number) {
  await run("DELETE FROM food_logs WHERE id = ? AND client_id = ?", [id, clientId]);
}

/** Log entries from one day to another, inclusive. */
export async function listFoodLogs(clientId: number, from: string, to: string): Promise<FoodLogEntry[]> {
  return (await run("SELECT * FROM food_logs WHERE client_id = ? AND day BETWEEN ? AND ? ORDER BY day, id", [clientId, from, to])).rows.map(toEntry);
}

/** Days with any food logged, from a day on. */
export async function foodLogDays(clientId: number, from: string): Promise<string[]> {
  return (await run("SELECT DISTINCT day FROM food_logs WHERE client_id = ? AND day >= ? ORDER BY day", [clientId, from])).rows.map((r) => String(r.day));
}
