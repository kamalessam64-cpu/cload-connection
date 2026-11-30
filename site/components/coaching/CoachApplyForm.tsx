"use client";

import { startTransition, useActionState, useRef } from "react";
import { useFocusFirstError } from "@/lib/use-focus-first-error";
import { CheckCircle2 } from "lucide-react";
import { applyCoachAction, type FormState } from "@/app/[locale]/coaching/actions";

const field = "w-full border-2 border-white/15 bg-navy px-4 py-3 text-[16px] font-normal text-white placeholder:text-ash focus:border-gold focus:outline-none";

/** A coach applies to use Peak's coaching tools; the admin approves. */
export function CoachApplyForm({ locale, copy }: { locale: string; copy: Record<string, string> & { errors: Record<string, string> } }) {
  const [state, action, pending] = useActionState<FormState, FormData>(applyCoachAction.bind(null, locale), {});
  const formRef = useRef<HTMLFormElement>(null);
  useFocusFirstError(formRef, state.errors?.length ? state : null);
  const bad = (k: string) => state.errors?.includes(k);
  if (state.ok) {
    return (
      <p role="status" data-coach-applied className="flex items-start gap-3 border-s-4 border-emerald-400 bg-emerald-400/10 p-6 text-[18px] text-white">
        <CheckCircle2 className="mt-1 h-6 w-6 shrink-0 text-emerald-400" aria-hidden="true" />
        {copy.sent}
      </p>
    );
  }
  const row = (k: string, input: React.ReactNode, optional = false) => (
    <label className="grid gap-2 text-[15px] text-mist">
      <span>
        {copy[k]} {optional && <span className="text-ash">({copy.optional})</span>}
      </span>
      {input}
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
      className="grid gap-5" data-coach-apply>
      <div className="grid gap-5 md:grid-cols-2">
        {row("specialty", <input name="specialty" required maxLength={120} placeholder={copy.specialtyHint} className={field} aria-invalid={bad("specialty")} />)}
        {row("city", <input name="city" required maxLength={80} className={field} aria-invalid={bad("city")} />)}
        {row("experienceYears", <input name="experienceYears" type="number" min={0} max={60} className={field} aria-invalid={bad("experienceYears")} />, true)}
        {row("certifications", <input name="certifications" maxLength={300} placeholder="NSCA-CSCS, NASM-CPT…" className={field} />, true)}
      </div>
      {row("bio", <textarea name="bio" rows={5} maxLength={1500} className={field} />, true)}
      <label className="flex items-start gap-3 text-[14px] text-mist">
        <input type="checkbox" name="consent" required className="mt-1 h-4 w-4 accent-[#F0B82E]" data-coach-consent />
        <span>{copy.consent}</span>
      </label>
      {bad("consent") && <span className="text-[13px] text-red-300">{copy.errors.consent}</span>}
      <button type="submit" disabled={pending} className="btn-solid w-fit disabled:opacity-60" data-coach-submit>
        {pending ? copy.sending : copy.send}
      </button>
    </form>
  );
}
