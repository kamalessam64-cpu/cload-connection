"use client";

import { startTransition, useActionState, useState } from "react";
import { Plus, X } from "lucide-react";
import { logFoodAction, type LogState } from "@/app/[locale]/train/actions";
import { LOG_MEALS, macrosFor, type LogMeal } from "@/lib/nutrition";
import { FoodPicker, foodName, type PickedFood, type PickerCopy } from "./FoodPicker";

export type LoggerCopy = Record<
  "addFood" | "quickAdd" | "amount" | "grams" | "servings" | "meal" | "add" | "adding" | "added" | "cancel" | "name" | "kcal" | "protein" | "carbs" | "fat" | "quickHint",
  string
> & { meals: Record<LogMeal, string>; errors: Record<"signin" | "food" | "amount" | "day", string>; picker: PickerCopy };

const field = "w-full border-2 border-white/15 bg-navy px-3 py-2.5 text-white focus:border-gold focus:outline-none";

/** Adds food to the day: pick from the database and choose a portion, or type a quick entry. */
export function FoodLogger({ locale, day, defaultMeal, copy }: { locale: string; day: string; defaultMeal: LogMeal; copy: LoggerCopy }) {
  const [mode, setMode] = useState<"idle" | "pick" | "amount" | "quick">("idle");
  const [food, setFood] = useState<PickedFood | null>(null);
  const [portion, setPortion] = useState("g");
  const [qty, setQty] = useState("100");
  const [meal, setMeal] = useState<LogMeal>(defaultMeal);
  const [state, action, pending] = useActionState<LogState, FormData>(logFoodAction.bind(null, locale), {});
  const [seen, setSeen] = useState<LogState | null>(null);
  // close the form once the entry is saved
  if (state.ok && state !== seen) {
    setSeen(state);
    setMode("idle");
    setFood(null);
  }

  const p = food?.portions.find((x) => x.label === portion);
  const grams = Math.round((p ? p.grams * (Number(qty) || 0) : Number(qty) || 0) * 10) / 10;
  const preview = food ? macrosFor(food, grams) : null;

  const submit = (fd: FormData) => {
    fd.set("day", day);
    fd.set("meal", meal);
    startTransition(() => action(fd));
  };

  const mealSelect = (
    <label className="grid gap-1 text-[13px] text-mist">
      {copy.meal}
      <select value={meal} onChange={(e) => setMeal(e.target.value as LogMeal)} className={field} data-log-meal>
        {LOG_MEALS.map((m) => (
          <option key={m} value={m}>
            {copy.meals[m]}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <div data-food-logger>
      {mode === "idle" && (
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={() => setMode("pick")} className="btn-solid" data-open-food-search>
            <Plus className="h-5 w-5" aria-hidden="true" /> {copy.addFood}
          </button>
          <button type="button" onClick={() => setMode("quick")} className="btn-line" data-open-quick>
            {copy.quickAdd}
          </button>
          {state.ok && (
            <span role="status" className="self-center text-[14px] text-emerald-400" data-food-added>
              {copy.added}
            </span>
          )}
        </div>
      )}

      {mode === "pick" && (
        <FoodPicker
          lang={locale}
          copy={copy.picker}
          onClose={() => setMode("idle")}
          onPick={(f) => {
            setFood(f);
            const first = f.portions[0];
            setPortion(first ? first.label : "g");
            setQty(first ? "1" : "100");
            setMode("amount");
          }}
        />
      )}

      {mode === "amount" && food && (
        <form
          className="grid gap-4 border-t-4 border-gold bg-navy-deep p-5"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData();
            fd.set("foodId", food.id);
            fd.set("grams", String(grams));
            submit(fd);
          }}
          data-amount-form
        >
          <div className="flex items-start gap-3">
            <p className="flex-1 text-[18px] text-white">{foodName(food, locale)}</p>
            <button type="button" aria-label={copy.cancel} onClick={() => setMode("idle")} className="p-1 text-ash hover:text-white">
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <label className="grid gap-1 text-[13px] text-mist">
              {copy.amount}
              <input value={qty} onChange={(e) => setQty(e.target.value.replace(",", ".").slice(0, 7))} inputMode="decimal" className={field} data-qty />
            </label>
            <label className="grid gap-1 text-[13px] text-mist">
              {copy.servings}
              <select value={portion} onChange={(e) => (setPortion(e.target.value), setQty(e.target.value === "g" ? "100" : "1"))} className={field} data-portion>
                {food.portions.map((x) => (
                  <option key={x.label} value={x.label}>
                    {x.label} ({x.grams} g)
                  </option>
                ))}
                <option value="g">{copy.grams}</option>
              </select>
            </label>
            {mealSelect}
          </div>
          {preview && (
            <p className="text-[14px] text-mist" dir="ltr" data-preview>
              {grams} g · {preview.kcal} kcal · P {preview.protein} · C {preview.carbs} · F {preview.fat}
            </p>
          )}
          {state.error && <p className="text-[13px] text-red-300">{copy.errors[state.error]}</p>}
          <button className="btn-solid w-fit disabled:opacity-60" disabled={pending || grams <= 0} data-log-food>
            {pending ? copy.adding : copy.add}
          </button>
        </form>
      )}

      {mode === "quick" && (
        <form
          className="grid gap-4 border-t-4 border-gold bg-navy-deep p-5"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            fd.set("foodId", "quick");
            submit(fd);
          }}
          data-quick-form
        >
          <div className="flex items-start gap-3">
            <p className="flex-1 text-[14px] text-ash">{copy.quickHint}</p>
            <button type="button" aria-label={copy.cancel} onClick={() => setMode("idle")} className="p-1 text-ash hover:text-white">
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
            <label className="grid gap-1 text-[13px] text-mist">
              {copy.name}
              <input name="name" required maxLength={80} className={field} />
            </label>
            {mealSelect}
          </div>
          <div className="grid grid-cols-4 gap-2">
            {(["kcal", "protein", "carbs", "fat"] as const).map((k) => (
              <label key={k} className="grid gap-1 text-[12px] text-ash">
                {copy[k]}
                <input name={k} inputMode="decimal" required={k === "kcal"} className={field} data-quick={k} />
              </label>
            ))}
          </div>
          {state.error && <p className="text-[13px] text-red-300">{copy.errors[state.error]}</p>}
          <button className="btn-solid w-fit disabled:opacity-60" disabled={pending} data-log-quick>
            {pending ? copy.adding : copy.add}
          </button>
        </form>
      )}
    </div>
  );
}
