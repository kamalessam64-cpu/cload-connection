"use client";

import { startTransition, useActionState, useRef } from "react";
import { useFocusFirstError } from "@/lib/use-focus-first-error";
import { saveIntakeAction, type FormState } from "@/app/[locale]/coaching/actions";
import type { Intake } from "@/lib/coaching";
import { cn } from "@/lib/utils";

const field = "w-full border-2 border-white/15 bg-navy px-4 py-3 text-[16px] font-normal text-white placeholder:text-ash focus:border-gold focus:outline-none";

export type IntakeCopy = {
  labels: Record<string, string>;
  goals: Record<string, string>;
  levels: Record<string, string>;
  kit: Record<string, string>;
  health: Record<string, string>;
  healthIntro: string;
  yes: string;
  no: string;
  consent: string;
  save: string;
  saving: string;
  fix: string;
  errors: Record<string, string>;
};

/** The client's starting questionnaire: goals, experience, schedule, equipment, body data and a health check. */
export function IntakeForm({ locale, copy, initial, goals, levels, kit, health }: { locale: string; copy: IntakeCopy; initial?: Intake; goals: readonly string[]; levels: readonly string[]; kit: readonly string[]; health: readonly string[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveIntakeAction.bind(null, locale), {});
  const formRef = useRef<HTMLFormElement>(null);
  useFocusFirstError(formRef, state.errors?.length ? state : null);
  const bad = (k: string) => state.errors?.includes(k);
  const L = copy.labels;
  const label = (k: string, node: React.ReactNode, optional = false) => (
    <label className="grid gap-2 text-[15px] text-mist">
      <span>
        {L[k]} {optional && <span className="text-ash">({L.optional})</span>}
      </span>
      {node}
      {bad(k) && <span className="text-[13px] text-red-300">{copy.errors[k]}</span>}
    </label>
  );

  return (
    <form
      ref={formRef}
      // submitted by hand so React does not clear the fields when the server sends back errors
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => action(fd));
      }}
      className="grid gap-8" data-intake-form>
      <fieldset className="grid gap-5">
        <legend className="athletic mb-2 text-[26px] text-white rtl:text-[22px]">{L.sectionGoal}</legend>
        {label(
          "goal",
          <select name="goal" defaultValue={initial?.goal ?? ""} required className={field} aria-invalid={bad("goal")}>
            <option value="" disabled>
              {L.choose}
            </option>
            {goals.map((g) => (
              <option key={g} value={g}>
                {copy.goals[g]}
              </option>
            ))}
          </select>,
        )}
        {label("goalDetails", <textarea name="goalDetails" rows={3} maxLength={500} defaultValue={initial?.goalDetails} className={field} />, true)}
      </fieldset>

      <fieldset className="grid gap-5 md:grid-cols-3">
        <legend className="athletic mb-2 text-[26px] text-white rtl:text-[22px]">{L.sectionTraining}</legend>
        {label(
          "level",
          <select name="level" defaultValue={initial?.level ?? ""} required className={field} aria-invalid={bad("level")}>
            <option value="" disabled>
              {L.choose}
            </option>
            {levels.map((l) => (
              <option key={l} value={l}>
                {copy.levels[l]}
              </option>
            ))}
          </select>,
        )}
        {label("daysPerWeek", <input name="daysPerWeek" type="number" min={1} max={7} defaultValue={initial?.daysPerWeek ?? 3} className={field} />)}
        {label("minutes", <input name="minutes" type="number" min={15} max={180} step={5} defaultValue={initial?.minutes ?? 60} className={field} />)}
        <div className="grid gap-2 text-[15px] text-mist md:col-span-3">
          <span>{L.kit}</span>
          <div className="flex flex-wrap gap-3">
            {kit.map((k) => (
              <label key={k} className="flex items-center gap-2 border-2 border-white/15 px-4 py-2 has-[:checked]:border-gold">
                <input type="checkbox" name="kit" value={k} defaultChecked={initial?.kit?.includes(k as never)} className="h-4 w-4 accent-[#F0B82E]" />
                {copy.kit[k]}
              </label>
            ))}
          </div>
        </div>
        {label("sport", <input name="sport" maxLength={120} defaultValue={initial?.sport} className={field} />, true)}
      </fieldset>

      <fieldset className="grid gap-5 md:grid-cols-3">
        <legend className="athletic mb-2 text-[26px] text-white rtl:text-[22px]">{L.sectionBody}</legend>
        {label("age", <input name="age" type="number" min={12} max={100} defaultValue={initial?.age} className={field} aria-invalid={bad("age")} />, true)}
        {label("heightCm", <input name="heightCm" type="number" min={100} max={250} defaultValue={initial?.heightCm} className={field} aria-invalid={bad("heightCm")} />, true)}
        {label("weightKg", <input name="weightKg" type="number" min={30} max={300} defaultValue={initial?.weightKg} className={field} aria-invalid={bad("weightKg")} />, true)}
        <div className="md:col-span-3">{label("injuries", <textarea name="injuries" rows={3} maxLength={1000} defaultValue={initial?.injuries} className={field} />, true)}</div>
      </fieldset>

      <fieldset className={cn("grid gap-3 border-2 p-5", bad("health") ? "border-red-400" : "border-white/10")} data-health>
        <legend className="athletic px-2 text-[26px] text-white rtl:text-[22px]">{L.sectionHealth}</legend>
        <p className="text-[15px] text-mist">{copy.healthIntro}</p>
        {health.map((q) => (
          <div key={q} className="grid gap-2 border-b border-white/10 py-3 md:grid-cols-[1fr_auto] md:items-center">
            <span className="text-[15px] text-white">{copy.health[q]}</span>
            <span className="flex gap-4">
              {(["no", "yes"] as const).map((v) => (
                <label key={v} className="flex items-center gap-2 text-[15px]">
                  <input type="radio" name={`health_${q}`} value={v} required defaultChecked={initial ? initial.health?.[q as never] === (v === "yes") : undefined} className="h-4 w-4 accent-[#F0B82E]" />
                  {v === "yes" ? copy.yes : copy.no}
                </label>
              ))}
            </span>
          </div>
        ))}
        {bad("health") && <span className="text-[13px] text-red-300">{copy.errors.health}</span>}
      </fieldset>

      {label("notes", <textarea name="notes" rows={3} maxLength={1000} defaultValue={initial?.notes} className={field} />, true)}

      <label className="flex items-start gap-3 text-[14px] text-mist">
        <input type="checkbox" name="consent" required className="mt-1 h-4 w-4 accent-[#F0B82E]" data-intake-consent />
        <span>{copy.consent}</span>
      </label>
      {bad("consent") && <span className="text-[13px] text-red-300">{copy.errors.consent}</span>}

      <button type="submit" disabled={pending} className="btn-solid w-fit disabled:opacity-60" data-intake-save>
        {pending ? copy.saving : copy.save}
      </button>
      {state.errors?.length ? (
        <p role="alert" className="text-red-300">
          {state.errors.includes("coach") ? copy.errors.coach : copy.fix}
        </p>
      ) : null}
    </form>
  );
}
