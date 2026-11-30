/**
 * Peak Coaching nutrition: daily targets, the coach's written meal plan, and the client's food log.
 * Pure functions only; storage lives in nutrition-repo.ts.
 */

export type Macros = { kcal: number; protein: number; carbs: number; fat: number; fiber: number };
export type Targets = { kcal: number; protein: number; carbs: number; fat: number; fiber: number; waterL: number };

const r1 = (n: number) => Math.round(n * 10) / 10;
const clamp = (n: unknown, min: number, max: number, fallback: number) => {
  const v = Number(n);
  return Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;
};
const s = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max);

export const ZERO: Macros = { kcal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 };

/** Macros for an amount of a food whose values are per 100 g. */
export function macrosFor(per100: Macros, grams: number): Macros {
  const k = grams / 100;
  return { kcal: Math.round(per100.kcal * k), protein: r1(per100.protein * k), carbs: r1(per100.carbs * k), fat: r1(per100.fat * k), fiber: r1(per100.fiber * k) };
}

export function sumMacros(list: Macros[]): Macros {
  const t = list.reduce((a, m) => ({ kcal: a.kcal + m.kcal, protein: a.protein + m.protein, carbs: a.carbs + m.carbs, fat: a.fat + m.fat, fiber: a.fiber + m.fiber }), ZERO);
  return { kcal: Math.round(t.kcal), protein: r1(t.protein), carbs: r1(t.carbs), fat: r1(t.fat), fiber: r1(t.fiber) };
}

// ---------- targets ----------

export const ACTIVITY = { low: 1.2, light: 1.375, moderate: 1.55, high: 1.725, athlete: 1.9 } as const;
export type Activity = keyof typeof ACTIVITY;
export const NUTRITION_GOALS = ["lose", "maintain", "gain"] as const;
export type NutritionGoal = (typeof NUTRITION_GOALS)[number];

/** Protein per kg of body weight for each goal (sport-nutrition ranges, ISSN 2017: 1.4-2.0 g/kg). */
const PROTEIN_PER_KG: Record<NutritionGoal, number> = { lose: 2.0, maintain: 1.6, gain: 1.8 };
const GOAL_FACTOR: Record<NutritionGoal, number> = { lose: 0.8, maintain: 1, gain: 1.1 };

/**
 * A starting point the coach can change: Mifflin-St Jeor resting energy, times activity, adjusted for the goal.
 * Protein by body weight, fat at 25% of calories, carbohydrate for the rest.
 */
export function suggestTargets(p: { sex: "male" | "female"; age: number; heightCm: number; weightKg: number; activity: Activity; goal: NutritionGoal }): Targets {
  const bmr = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + (p.sex === "male" ? 5 : -161);
  const kcal = Math.round((bmr * ACTIVITY[p.activity] * GOAL_FACTOR[p.goal]) / 10) * 10;
  const protein = Math.round(p.weightKg * PROTEIN_PER_KG[p.goal]);
  const fat = Math.round((kcal * 0.25) / 9);
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  const fiber = Math.round((kcal / 1000) * 14);
  const waterL = r1(p.weightKg * 0.035);
  return { kcal, protein, carbs, fat, fiber, waterL };
}

/** Suggested nutrition goal from the training intake goal. */
export const goalFromIntake = (g?: string): NutritionGoal => (g === "fat-loss" ? "lose" : g === "muscle" ? "gain" : "maintain");
/** Suggested activity from training days per week. */
export const activityFromDays = (d?: number): Activity => (!d ? "light" : d <= 2 ? "light" : d <= 4 ? "moderate" : "high");

export function parseTargets(get: (k: string) => unknown): Targets | null {
  const kcal = Math.round(clamp(get("kcal"), 0, 8000, 0));
  if (kcal < 800) return null;
  return {
    kcal,
    protein: Math.round(clamp(get("protein"), 0, 500, 0)),
    carbs: Math.round(clamp(get("carbs"), 0, 1000, 0)),
    fat: Math.round(clamp(get("fat"), 0, 400, 0)),
    fiber: Math.round(clamp(get("fiber"), 0, 100, 0)),
    waterL: r1(clamp(get("waterL"), 0, 10, 0)),
  };
}

/** Calories from the three macros, to show whether the targets add up. */
export const kcalFromMacros = (t: Pick<Targets, "protein" | "carbs" | "fat">) => Math.round(t.protein * 4 + t.carbs * 4 + t.fat * 9);

// ---------- meal plan ----------

export type PlanItem = { key: string; foodId: string; grams: number; portion: string };
export type PlanMeal = { key: string; name: string; time: string; notes: string; items: PlanItem[] };
export const MEAL_LIMITS = { meals: 8, items: 15 } as const;

const key = (v: unknown, fallback: string) => {
  const k = String(v ?? "").replace(/[^a-z0-9]/gi, "").slice(0, 24);
  return k || fallback;
};

/** Cleans a meal plan sent by the coach's browser. Foods must exist (library or the coach's own). */
export function parseMeals(raw: unknown, isKnown: (foodId: string) => boolean): PlanMeal[] {
  const meals: PlanMeal[] = [];
  const seen = new Set<string>();
  for (const [mi, m] of (Array.isArray(raw) ? raw : []).slice(0, MEAL_LIMITS.meals).entries()) {
    const x = (m ?? {}) as Record<string, unknown>;
    let k = key(x.key, `m${mi + 1}`);
    if (seen.has(k)) k = `${k}${mi}`;
    seen.add(k);
    const items: PlanItem[] = [];
    for (const [ii, it] of (Array.isArray(x.items) ? x.items : []).slice(0, MEAL_LIMITS.items).entries()) {
      const y = (it ?? {}) as Record<string, unknown>;
      const foodId = String(y.foodId ?? "");
      if (!isKnown(foodId)) continue;
      items.push({ key: key(y.key, `i${ii + 1}`), foodId, grams: Math.round(clamp(y.grams, 1, 3000, 100)), portion: s(y.portion, 60) });
    }
    const name = s(x.name, 40) || `Meal ${mi + 1}`;
    meals.push({ key: k, name, time: /^\d{2}:\d{2}$/.test(String(x.time)) ? String(x.time) : "", notes: s(x.notes, 1000), items });
  }
  return meals;
}

// ---------- food log ----------

export const LOG_MEALS = ["breakfast", "lunch", "dinner", "snacks"] as const;
export type LogMeal = (typeof LOG_MEALS)[number];
export type FoodLogEntry = Macros & { id: number; day: string; meal: LogMeal; foodId: string; name: string; grams: number };

export const isDay = (d: unknown): d is string => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d));
export const asLogMeal = (m: unknown): LogMeal => ((LOG_MEALS as readonly string[]).includes(String(m)) ? (m as LogMeal) : "snacks");

/** A day before or after another, as YYYY-MM-DD. */
export function shiftDay(day: string, by: number): string {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + by);
  return d.toISOString().slice(0, 10);
}

/** How close a day came to its targets: 0-100+ percent for each. */
export function progress(total: Macros, t: Targets) {
  const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : 0);
  return { kcal: pct(total.kcal, t.kcal), protein: pct(total.protein, t.protein), carbs: pct(total.carbs, t.carbs), fat: pct(total.fat, t.fat), fiber: pct(total.fiber, t.fiber) };
}

/** Averages over the days that have any food logged (empty days are not counted as zero). */
export function dailyAverages(entries: Pick<FoodLogEntry, "day" | keyof Macros>[]): { days: number; avg: Macros } {
  const byDay = new Map<string, Macros[]>();
  for (const e of entries) byDay.set(e.day, [...(byDay.get(e.day) ?? []), e]);
  const totals = [...byDay.values()].map(sumMacros);
  if (!totals.length) return { days: 0, avg: ZERO };
  const t = sumMacros(totals);
  const n = totals.length;
  return { days: n, avg: { kcal: Math.round(t.kcal / n), protein: r1(t.protein / n), carbs: r1(t.carbs / n), fat: r1(t.fat / n), fiber: r1(t.fiber / n) } };
}

/** The food name to show: Arabic when the page is Arabic and the food has one. */
export const foodName = (f: { name: string; nameAr?: string }, lang: string) => (lang === "ar" && f.nameAr ? f.nameAr : f.name);
