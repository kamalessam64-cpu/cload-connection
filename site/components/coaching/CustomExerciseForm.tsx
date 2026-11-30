"use client";

import { startTransition, useActionState, useRef } from "react";
import { createExerciseAction, type ExerciseState } from "@/app/[locale]/coach/actions";

export type ExerciseFormCopy = Record<"title" | "name" | "bodyPart" | "equipment" | "target" | "steps" | "stepsHint" | "media" | "mediaHint" | "save" | "saving" | "saved", string> & {
  errors: Record<"name" | "bodyPart" | "media", string>;
  parts: Record<string, string>;
};

const field = "w-full border-2 border-white/15 bg-navy px-3 py-2.5 text-white focus:border-gold focus:outline-none";

/** A coach adds an exercise that is not in the library, with their own steps and demo link. */
export function CustomExerciseForm({ locale, parts, copy }: { locale: string; parts: readonly string[]; copy: ExerciseFormCopy }) {
  const [state, action, pending] = useActionState<ExerciseState, FormData>(createExerciseAction.bind(null, locale), {});
  const form = useRef<HTMLFormElement>(null);
  const err = (k: keyof ExerciseFormCopy["errors"]) => (state.errors?.includes(k) ? <span className="text-[13px] text-red-300">{copy.errors[k]}</span> : null);

  return (
    <form
      ref={form}
      className="grid gap-4"
      data-custom-exercise
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => {
          action(fd);
        });
      }}
    >
      <h2 className="athletic text-[28px] text-white rtl:text-[22px]">{copy.title}</h2>
      <label className="grid gap-1.5 text-[14px] text-mist">
        {copy.name}
        <input name="name" required minLength={3} maxLength={80} className={field} />
        {err("name")}
      </label>
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="grid gap-1.5 text-[14px] text-mist">
          {copy.bodyPart}
          <select name="bodyPart" required className={field}>
            {parts.map((p) => (
              <option key={p} value={p}>
                {copy.parts[p] ?? p}
              </option>
            ))}
          </select>
          {err("bodyPart")}
        </label>
        <label className="grid gap-1.5 text-[14px] text-mist">
          {copy.equipment}
          <input name="equipment" maxLength={40} placeholder="body weight" className={field} />
        </label>
        <label className="grid gap-1.5 text-[14px] text-mist">
          {copy.target}
          <input name="target" maxLength={40} className={field} />
        </label>
      </div>
      <label className="grid gap-1.5 text-[14px] text-mist">
        {copy.steps}
        <textarea name="steps" rows={4} maxLength={3000} className={field} />
        <span className="text-[12px] text-ash">{copy.stepsHint}</span>
      </label>
      <label className="grid gap-1.5 text-[14px] text-mist">
        {copy.media}
        <input name="media" type="url" dir="ltr" maxLength={300} placeholder="https://" className={field} />
        <span className="text-[12px] text-ash">{copy.mediaHint}</span>
        {err("media")}
      </label>
      <div className="flex items-center gap-4">
        <button className="btn-solid w-fit disabled:opacity-60" disabled={pending}>
          {pending ? copy.saving : copy.save}
        </button>
        {state.ok && (
          <span role="status" className="text-emerald-400" data-exercise-saved>
            {copy.saved}
          </span>
        )}
      </div>
    </form>
  );
}
