"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { findRecords, parseSets, type Record_ } from "@/lib/coaching";
import { activeProgram, coachOf, listWorkouts, saveWorkout } from "@/lib/coaching-repo";
import { asLogMeal, isDay, macrosFor } from "@/lib/nutrition";
import { addFoodLogs, deleteFoodLog, foodsById, getNutritionPlan, knownFoodIds } from "@/lib/nutrition-repo";

export type FinishResult = { ok: true; id: number; records: Record_[]; sets: number } | { ok: false; error: "signin" | "program" | "empty" };

/** Saves a finished workout from the client's active program and reports new personal records. */
export async function finishWorkoutAction(locale: string, dayKey: string, setsJson: string, notes: string, startedAt: string): Promise<FinishResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "signin" };
  const program = await activeProgram(user.id);
  const day = program?.days.find((d) => d.key === dayKey);
  if (!program || !day) return { ok: false, error: "program" };
  let raw: unknown;
  try {
    raw = JSON.parse(setsJson);
  } catch {
    raw = [];
  }
  const sets = parseSets(raw, day);
  if (sets.length === 0) return { ok: false, error: "empty" };
  const history = (await listWorkouts(user.id, 500)).flatMap((w) => w.sets);
  const records = findRecords(sets, history);
  const started = /^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/.test(startedAt) ? startedAt : undefined;
  const log = await saveWorkout({ clientId: user.id, programId: program.id, dayKey: day.key, dayName: day.name, sets, notes: String(notes ?? "").trim().slice(0, 1000), startedAt: started });
  revalidatePath(`/${locale}/train`);
  return { ok: true, id: log.id, records, sets: sets.length };
}

// ---------- food log ----------

export type LogState = { ok?: boolean; at?: number; error?: "signin" | "food" | "amount" | "day" };

async function clientWithCoach() {
  const user = await getCurrentUser();
  if (!user) return null;
  const coach = await coachOf(user.id);
  return coach ? { user, coachId: coach.coachId } : null;
}

/** Logs one food: from the database (by portion or grams) or a quick entry with the client's own numbers. */
export async function logFoodAction(locale: string, _prev: LogState, form: FormData): Promise<LogState> {
  const c = await clientWithCoach();
  if (!c) return { error: "signin" };
  const day = String(form.get("day") ?? "");
  if (!isDay(day)) return { error: "day" };
  const meal = asLogMeal(form.get("meal"));
  const n = (k: string) => Number(String(form.get(k) ?? "").replace(",", "."));
  const foodId = String(form.get("foodId") ?? "");
  if (foodId === "quick") {
    const name = String(form.get("name") ?? "").trim().slice(0, 80);
    const kcal = n("kcal");
    if (!name || !(kcal > 0 && kcal < 5000)) return { error: "food" };
    const v = (k: string) => (n(k) >= 0 && n(k) < 500 ? Math.round(n(k) * 10) / 10 : 0);
    await addFoodLogs(c.user.id, [{ day, meal, foodId: "quick", name, grams: 0, kcal: Math.round(kcal), protein: v("protein"), carbs: v("carbs"), fat: v("fat"), fiber: 0 }]);
  } else {
    if (!(await knownFoodIds(c.coachId))(foodId)) return { error: "food" };
    const food = (await foodsById([foodId])).get(foodId)!;
    const grams = Math.round(n("grams") * 10) / 10;
    if (!(grams > 0 && grams <= 5000)) return { error: "amount" };
    await addFoodLogs(c.user.id, [{ day, meal, foodId, name: food.name, grams, ...macrosFor(food, grams) }]);
  }
  revalidatePath(`/${locale}/train/nutrition`);
  return { ok: true, at: Date.now() };
}

/** Logs a whole meal from the coach's plan in one tap. */
export async function logPlanMealAction(locale: string, day: string, mealKey: string, form: FormData) {
  const meal = String(form.get("meal") ?? "");
  const c = await clientWithCoach();
  if (!c || !isDay(day)) return;
  const plan = await getNutritionPlan(c.user.id);
  const m = plan?.meals.find((x) => x.key === mealKey);
  if (!m) return;
  const foods = await foodsById(m.items.map((i) => i.foodId));
  await addFoodLogs(
    c.user.id,
    m.items.flatMap((i) => {
      const f = foods.get(i.foodId);
      return f ? [{ day, meal: asLogMeal(meal), foodId: f.id, name: f.name, grams: i.grams, ...macrosFor(f, i.grams) }] : [];
    }),
  );
  revalidatePath(`/${locale}/train/nutrition`);
}

export async function deleteFoodLogAction(locale: string, id: number) {
  const user = await getCurrentUser();
  if (!user) return;
  await deleteFoodLog(user.id, id);
  revalidatePath(`/${locale}/train/nutrition`);
}
