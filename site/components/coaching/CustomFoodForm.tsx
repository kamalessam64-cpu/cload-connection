"use client";

import { startTransition, useActionState, useState } from "react";
import { createFoodAction, type FoodState } from "@/app/[locale]/coach/actions";

export type FoodFormCopy = Record<"title" | "body" | "name" | "nameAr" | "per100" | "kcal" | "protein" | "carbs" | "fat" | "fiber" | "portion" | "portionLabel" | "portionGrams" | "save" | "saving" | "saved", string> & {
  errors: Record<"name" | "values" | "portion", string>;
};

const field = "w-full border-2 border-white/15 bg-navy px-3 py-2.5 text-white focus:border-gold focus:outline-none";

/** A coach adds a local dish or a brand with its values per 100 g (from the label or a trusted table). */
export function CustomFoodForm({ locale, copy }: { locale: string; copy: FoodFormCopy }) {
  const [state, action, pending] = useActionState<FoodState, FormData>(createFoodAction.bind(null, locale), {});
  const [formKey, setFormKey] = useState(0);
  const [lastOk, setLastOk] = useState<FoodState | null>(null);
  // a new empty form after each saved food
  if (state.ok && state !== lastOk) {
    setLastOk(state);
    setFormKey((k) => k + 1);
  }

  return (
    <form
      key={formKey}
      className="grid gap-4"
      data-custom-food
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => action(fd));
      }}
    >
      <h2 className="athletic text-[26px] text-white rtl:text-[22px]">{copy.title}</h2>
      <p className="text-[13px] text-ash">{copy.body}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1.5 text-[14px] text-mist">
          {copy.name}
          <input name="name" required maxLength={80} className={field} />
        </label>
        <label className="grid gap-1.5 text-[14px] text-mist">
          {copy.nameAr}
          <input name="nameAr" maxLength={80} dir="rtl" className={field} />
        </label>
      </div>
      {state.errors?.includes("name") && <span className="text-[13px] text-red-300">{copy.errors.name}</span>}
      <fieldset className="grid gap-2">
        <legend className="mb-2 text-[14px] text-mist">{copy.per100}</legend>
        <div className="grid grid-cols-5 gap-2">
          {(["kcal", "protein", "carbs", "fat", "fiber"] as const).map((k) => (
            <label key={k} className="grid gap-1 text-[12px] text-ash">
              {copy[k]}
              <input name={k} inputMode="decimal" required={k !== "fiber"} className={field} data-food-value={k} />
            </label>
          ))}
        </div>
        {state.errors?.includes("values") && <span className="text-[13px] text-red-300">{copy.errors.values}</span>}
      </fieldset>
      <fieldset className="grid gap-2">
        <legend className="mb-2 text-[14px] text-mist">{copy.portion}</legend>
        <div className="grid grid-cols-[1fr_120px] gap-2">
          <input name="portionLabel" maxLength={40} placeholder={copy.portionLabel} aria-label={copy.portionLabel} className={field} />
          <input name="portionGrams" inputMode="decimal" placeholder={copy.portionGrams} aria-label={copy.portionGrams} className={field} />
        </div>
        {state.errors?.includes("portion") && <span className="text-[13px] text-red-300">{copy.errors.portion}</span>}
      </fieldset>
      <div className="flex items-center gap-4">
        <button className="btn-solid w-fit disabled:opacity-60" disabled={pending}>
          {pending ? copy.saving : copy.save}
        </button>
        {state.ok && (
          <span role="status" className="text-emerald-400" data-food-saved>
            {copy.saved}
          </span>
        )}
      </div>
    </form>
  );
}
