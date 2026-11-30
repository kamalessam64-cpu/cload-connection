"use client";

import { startTransition, useActionState, useState } from "react";
import { Calculator, Plus, Trash2, X } from "lucide-react";
import { saveNutritionAction, type NutritionSaveState } from "@/app/[locale]/coach/actions";
import { ACTIVITY, kcalFromMacros, macrosFor, NUTRITION_GOALS, suggestTargets, sumMacros, type Activity, type NutritionGoal, type PlanMeal, type Targets } from "@/lib/nutrition";
import { cn } from "@/lib/utils";
import { FoodPicker, foodName, type PickedFood, type PickerCopy } from "./FoodPicker";

export type NutritionCopy = Record<
  | "calcTitle" | "calcBody" | "sex" | "male" | "female" | "age" | "height" | "weight" | "activity" | "goal" | "suggest"
  | "targetsTitle" | "kcal" | "protein" | "carbs" | "fat" | "fiber" | "water" | "macroCheck" | "noTargets"
  | "mealsTitle" | "mealsBody" | "addMeal" | "mealName" | "time" | "mealNotes" | "addFood" | "grams" | "remove" | "removeMeal" | "mealTotal" | "planTotal" | "ofTarget"
  | "notes" | "notesHint" | "save" | "saving" | "saved" | "unsaved" | "targetsError",
  string
> & { activities: Record<Activity, string>; goals: Record<NutritionGoal, string>; picker: PickerCopy };

type Defaults = { age?: number; heightCm?: number; weightKg?: number; activity: Activity; goal: NutritionGoal };

let seq = 0;
const uid = (p: string) => `${p}${Date.now().toString(36)}${(seq++).toString(36)}`.slice(0, 24);
const field = "w-full border-2 border-white/15 bg-navy px-3 py-2 text-white focus:border-gold focus:outline-none";
const T_KEYS = ["kcal", "protein", "carbs", "fat", "fiber", "waterL"] as const;

/** The coach sets a client's daily targets (with a calculator) and writes meals from the food database. */
export function NutritionEditor({ locale, clientId, initial, foods: initialFoods, defaults, copy }: { locale: string; clientId: number; initial: { targets: Targets | null; meals: PlanMeal[]; notes: string }; foods: Record<string, PickedFood>; defaults: Defaults; copy: NutritionCopy }) {
  const [t, setT] = useState<Record<(typeof T_KEYS)[number], string>>(() => Object.fromEntries(T_KEYS.map((k) => [k, initial.targets ? String(initial.targets[k]) : ""])) as Record<(typeof T_KEYS)[number], string>);
  const [calc, setCalc] = useState({ sex: "male" as "male" | "female", age: String(defaults.age ?? ""), heightCm: String(defaults.heightCm ?? ""), weightKg: String(defaults.weightKg ?? ""), activity: defaults.activity, goal: defaults.goal });
  const [meals, setMeals] = useState<PlanMeal[]>(initial.meals);
  const [notes, setNotes] = useState(initial.notes);
  const [foods, setFoods] = useState(initialFoods);
  const [picker, setPicker] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [state, action, pending] = useActionState<NutritionSaveState, FormData>(saveNutritionAction.bind(null, locale, clientId), {});

  const changeMeals = (fn: (m: PlanMeal[]) => PlanMeal[]) => {
    setMeals(fn);
    setDirty(true);
  };
  const canSuggest = [calc.age, calc.heightCm, calc.weightKg].every((v) => Number(v) > 0);
  const num = (v: string) => Number(v) || 0;
  const macroKcal = kcalFromMacros({ protein: num(t.protein), carbs: num(t.carbs), fat: num(t.fat) });
  const mealTotal = (m: PlanMeal) => sumMacros(m.items.flatMap((i) => (foods[i.foodId] ? [macrosFor(foods[i.foodId], i.grams)] : [])));
  const planTotal = sumMacros(meals.map(mealTotal));
  const vs = (v: number, target: string) => (num(target) > 0 ? ` (${Math.round((v / num(target)) * 100)}% ${copy.ofTarget})` : "");

  function save() {
    const fd = new FormData();
    for (const k of T_KEYS) fd.set(k, t[k]);
    fd.set("meals", JSON.stringify(meals));
    fd.set("notes", notes);
    setDirty(false);
    startTransition(() => action(fd));
  }

  return (
    <div className="grid gap-10" data-nutrition-editor>
      <section className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <div className="border border-white/10 bg-navy-deep p-5">
          <h2 className="athletic flex items-center gap-2 text-[24px] text-white rtl:text-[20px]">
            <Calculator className="h-5 w-5 text-gold" aria-hidden="true" /> {copy.calcTitle}
          </h2>
          <p className="mt-1 text-[13px] text-ash">{copy.calcBody}</p>
          <div className="mt-4 grid grid-cols-2 gap-3 text-[13px] text-mist">
            <label className="grid gap-1">
              {copy.sex}
              <select value={calc.sex} onChange={(e) => setCalc({ ...calc, sex: e.target.value as "male" | "female" })} className={field} data-calc="sex">
                <option value="male">{copy.male}</option>
                <option value="female">{copy.female}</option>
              </select>
            </label>
            {(["age", "heightCm", "weightKg"] as const).map((k) => (
              <label key={k} className="grid gap-1">
                {k === "age" ? copy.age : k === "heightCm" ? copy.height : copy.weight}
                <input inputMode="decimal" value={calc[k]} onChange={(e) => setCalc({ ...calc, [k]: e.target.value })} className={field} data-calc={k} />
              </label>
            ))}
            <label className="grid gap-1">
              {copy.activity}
              <select value={calc.activity} onChange={(e) => setCalc({ ...calc, activity: e.target.value as Activity })} className={field}>
                {(Object.keys(ACTIVITY) as Activity[]).map((a) => (
                  <option key={a} value={a}>
                    {copy.activities[a]}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1">
              {copy.goal}
              <select value={calc.goal} onChange={(e) => setCalc({ ...calc, goal: e.target.value as NutritionGoal })} className={field}>
                {NUTRITION_GOALS.map((g) => (
                  <option key={g} value={g}>
                    {copy.goals[g]}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <button
            type="button"
            disabled={!canSuggest}
            onClick={() => {
              const s = suggestTargets({ sex: calc.sex, age: num(calc.age), heightCm: num(calc.heightCm), weightKg: num(calc.weightKg), activity: calc.activity, goal: calc.goal });
              setT(Object.fromEntries(T_KEYS.map((k) => [k, String(s[k])])) as typeof t);
              setDirty(true);
            }}
            className="btn-line mt-4 !min-h-[42px] !text-[14px] disabled:opacity-40"
            data-suggest
          >
            {copy.suggest}
          </button>
        </div>

        <div className="border-t-4 border-gold bg-navy-deep p-5">
          <h2 className="athletic text-[24px] text-white rtl:text-[20px]">{copy.targetsTitle}</h2>
          <div className="mt-4 grid grid-cols-3 gap-3 text-[13px] text-mist">
            {T_KEYS.map((k) => (
              <label key={k} className="grid gap-1">
                {copy[k === "waterL" ? "water" : k]}
                <input
                  inputMode="decimal"
                  value={t[k]}
                  onChange={(e) => {
                    setT({ ...t, [k]: e.target.value });
                    setDirty(true);
                  }}
                  className={cn(field, k === "kcal" && "text-[20px] font-bold")}
                  data-target={k}
                />
              </label>
            ))}
          </div>
          {num(t.kcal) > 0 ? (
            <p className={cn("mt-3 text-[13px]", Math.abs(macroKcal - num(t.kcal)) > num(t.kcal) * 0.05 ? "text-gold" : "text-ash")} data-macro-check>
              {copy.macroCheck.replace("{n}", String(macroKcal))}
            </p>
          ) : (
            <p className="mt-3 text-[13px] text-ash">{copy.noTargets}</p>
          )}
          {state.error === "targets" && <p className="mt-2 text-[13px] text-red-300">{copy.targetsError}</p>}
        </div>
      </section>

      <section>
        <h2 className="athletic text-[30px] text-white rtl:text-[24px]">{copy.mealsTitle}</h2>
        <p className="mt-1 text-mist">{copy.mealsBody}</p>
        <div className="mt-5 grid gap-4">
          {meals.map((m) => {
            const total = mealTotal(m);
            return (
              <div key={m.key} className="border border-white/10 bg-navy-deep p-4" data-plan-meal={m.key}>
                <div className="flex flex-wrap items-center gap-3">
                  <input value={m.name} maxLength={40} aria-label={copy.mealName} onChange={(e) => changeMeals((ms) => ms.map((x) => (x.key === m.key ? { ...x, name: e.target.value } : x)))} className={cn(field, "max-w-[260px] text-[18px] font-semibold")} data-meal-name />
                  <input type="time" value={m.time} aria-label={copy.time} onChange={(e) => changeMeals((ms) => ms.map((x) => (x.key === m.key ? { ...x, time: e.target.value } : x)))} className={cn(field, "w-[130px]")} />
                  <span className="ms-auto text-[13px] text-mist" dir="ltr" data-meal-total>
                    {total.kcal} kcal · P {total.protein} · C {total.carbs} · F {total.fat}
                  </span>
                  <button type="button" aria-label={copy.removeMeal} onClick={() => changeMeals((ms) => ms.filter((x) => x.key !== m.key))} className="p-2 text-ash hover:text-red-300">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <ul className="mt-3 grid gap-2">
                  {m.items.map((i) => {
                    const f = foods[i.foodId];
                    const mac = f ? macrosFor(f, i.grams) : null;
                    return (
                      <li key={i.key} className="grid grid-cols-[1fr_auto_auto] items-center gap-2 border-b border-white/5 pb-2 sm:grid-cols-[1fr_auto_auto_auto]" data-plan-item={i.foodId}>
                        <span className="text-[15px] text-white">{f ? foodName(f, locale) : i.foodId}</span>
                        {f && f.portions.length > 0 ? (
                          <select
                            value={i.portion || ""}
                            aria-label={copy.grams}
                            onChange={(e) => {
                              const p = f.portions.find((x) => x.label === e.target.value);
                              changeMeals((ms) => ms.map((x) => (x.key !== m.key ? x : { ...x, items: x.items.map((y) => (y.key === i.key ? { ...y, portion: p?.label ?? "", grams: p?.grams ?? y.grams } : y)) })));
                            }}
                            className="hidden max-w-[180px] border-2 border-white/15 bg-navy px-2 py-1.5 text-[13px] sm:block"
                          >
                            <option value="">{copy.grams}</option>
                            {f.portions.map((p) => (
                              <option key={p.label} value={p.label}>
                                {p.label} ({p.grams} g)
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span className="hidden sm:block" />
                        )}
                        <label className="flex items-center gap-1 text-[13px] text-ash">
                          <input inputMode="decimal" value={i.grams} aria-label={copy.grams} onChange={(e) => changeMeals((ms) => ms.map((x) => (x.key !== m.key ? x : { ...x, items: x.items.map((y) => (y.key === i.key ? { ...y, grams: Number(e.target.value) || 0, portion: "" } : y)) })))} className="w-[72px] border-2 border-white/15 bg-navy px-2 py-1.5 text-center text-white" data-grams />
                          g
                        </label>
                        <span className="col-span-3 flex items-center justify-between gap-2 text-[12px] text-ash sm:col-span-1 sm:justify-end">
                          <span dir="ltr">{mac ? `${mac.kcal} kcal · P ${mac.protein}` : ""}</span>
                          <button type="button" aria-label={copy.remove} onClick={() => changeMeals((ms) => ms.map((x) => (x.key !== m.key ? x : { ...x, items: x.items.filter((y) => y.key !== i.key) })))} className="p-1 text-ash hover:text-red-300">
                            <X className="h-4 w-4" />
                          </button>
                        </span>
                      </li>
                    );
                  })}
                </ul>
                <textarea value={m.notes} maxLength={1000} rows={2} placeholder={copy.mealNotes} onChange={(e) => changeMeals((ms) => ms.map((x) => (x.key === m.key ? { ...x, notes: e.target.value } : x)))} className={cn(field, "mt-3 text-[14px]")} />
                <button type="button" onClick={() => setPicker(m.key)} className="btn-line mt-3 !min-h-[40px] !text-[13px]" data-add-food>
                  <Plus className="h-4 w-4" aria-hidden="true" /> {copy.addFood}
                </button>
              </div>
            );
          })}
        </div>
        <button type="button" disabled={meals.length >= 8} onClick={() => changeMeals((ms) => [...ms, { key: uid("m"), name: `${copy.mealName} ${ms.length + 1}`, time: "", notes: "", items: [] }])} className="btn-line mt-4 disabled:opacity-40" data-add-meal>
          <Plus className="h-5 w-5" aria-hidden="true" /> {copy.addMeal}
        </button>
        {meals.length > 0 && (
          <p className="mt-5 border-s-4 border-gold bg-gold/10 p-3 text-[14px] text-white" data-plan-total>
            {copy.planTotal}: <span dir="ltr">{planTotal.kcal} kcal{vs(planTotal.kcal, t.kcal)} · P {planTotal.protein} g{vs(planTotal.protein, t.protein)} · C {planTotal.carbs} g · F {planTotal.fat} g</span>
          </p>
        )}
      </section>

      <label className="grid gap-2 text-[14px] text-mist">
        {copy.notes}
        <textarea value={notes} maxLength={2000} rows={4} placeholder={copy.notesHint} onChange={(e) => (setNotes(e.target.value), setDirty(true))} className={field} data-nutrition-notes />
      </label>

      <div className="sticky bottom-0 z-20 -mx-6 flex flex-wrap items-center gap-4 border-t border-white/10 bg-navy/95 px-6 py-4 backdrop-blur">
        <button type="button" onClick={save} disabled={pending} className="btn-solid disabled:opacity-60" data-save-nutrition>
          {pending ? copy.saving : copy.save}
        </button>
        <span className="text-[14px]" data-save-state>
          {dirty ? <span className="text-gold">{copy.unsaved}</span> : state.ok ? <span className="text-emerald-400">{copy.saved}</span> : null}
        </span>
      </div>

      {picker && (
        <FoodPicker
          lang={locale}
          copy={copy.picker}
          onClose={() => setPicker(null)}
          onPick={(f) => {
            const p = f.portions[0];
            setFoods((fs) => ({ ...fs, [f.id]: f }));
            changeMeals((ms) => ms.map((x) => (x.key === picker ? { ...x, items: [...x.items, { key: uid("i"), foodId: f.id, grams: p?.grams ?? 100, portion: p?.label ?? "" }] } : x)));
            setPicker(null);
          }}
        />
      )}
    </div>
  );
}
