"use client";

import { useRef, useState } from "react";
import { useFocusFirstError } from "@/lib/use-focus-first-error";
import { CheckCircle2, FileUp } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export type ApplyCopy = Record<
  | "name" | "email" | "phone" | "currentRole" | "city" | "experienceYears" | "link" | "linkHint" | "certifications" | "message"
  | "cv" | "cvHint" | "cvChoose" | "consent" | "privacy" | "send" | "sending" | "sent" | "fix" | "busy" | "closed" | "required" | "optional",
  string
> & { errors: Record<string, string> };

type State = { status: "idle" | "sending" | "sent" | "error"; errors: string[]; message?: string };

const field = "w-full border-2 border-white/15 bg-navy px-4 py-3 text-[16px] font-normal text-white placeholder:text-ash focus:border-gold focus:outline-none aria-[invalid=true]:border-red-400";

/** The job application form: contact details, experience, a CV upload and privacy consent. */
export function ApplicationForm({ jobId, locale, copy }: { jobId: string; locale: string; copy: ApplyCopy }) {
  const [state, setState] = useState<State>({ status: "idle", errors: [] });
  const formRef = useRef<HTMLFormElement>(null);
  useFocusFirstError(formRef, state.errors.length ? state : null);
  const [fileName, setFileName] = useState("");
  const bad = (k: string) => state.errors.includes(k);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (state.status === "sending") return;
    setState({ status: "sending", errors: [] });
    try {
      const res = await fetch("/api/careers/apply", { method: "POST", body: new FormData(e.currentTarget) });
      const json = (await res.json()) as { ok: boolean; errors?: string[] | string };
      if (json.ok) return setState({ status: "sent", errors: [] });
      const errors = Array.isArray(json.errors) ? json.errors : [];
      const message = json.errors === "busy" ? copy.busy : json.errors === "closed" ? copy.closed : copy.fix;
      setState({ status: "error", errors, message });
    } catch {
      setState({ status: "error", errors: [], message: copy.busy });
    }
  }

  if (state.status === "sent") {
    return (
      <p role="status" data-application-sent className="flex items-start gap-3 border-s-4 border-emerald-400 bg-emerald-400/10 p-6 text-[18px] text-white">
        <CheckCircle2 className="mt-1 h-6 w-6 shrink-0 text-emerald-400" aria-hidden="true" />
        {copy.sent}
      </p>
    );
  }

  const input = (name: keyof ApplyCopy, props: React.InputHTMLAttributes<HTMLInputElement> = {}, required = true) => (
    <label className="grid gap-2 text-[14px] text-mist">
      <span>
        {copy[name] as string} {!required && <span className="text-ash">({copy.optional})</span>}
      </span>
      <input name={name} required={required} aria-invalid={bad(name)} className={field} {...props} />
      {bad(name) && <span className="text-[13px] text-red-300">{copy.errors[name]}</span>}
    </label>
  );

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="grid gap-5" data-application-form>
      <input type="hidden" name="jobId" value={jobId} />
      <input type="hidden" name="locale" value={locale} />
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      <div className="grid gap-5 md:grid-cols-2">
        {input("name", { autoComplete: "name", maxLength: 120 })}
        {input("email", { type: "email", autoComplete: "email", maxLength: 200, dir: "ltr" })}
        {input("phone", { type: "tel", autoComplete: "tel", inputMode: "tel", maxLength: 30, dir: "ltr", placeholder: "+20 100 000 0000" })}
        {input("currentRole", { autoComplete: "organization-title", maxLength: 120 })}
        {input("city", { autoComplete: "address-level2", maxLength: 80 })}
        {input("experienceYears", { type: "number", min: 0, max: 60, inputMode: "numeric" }, false)}
      </div>
      {input("link", { type: "url", maxLength: 300, dir: "ltr", placeholder: copy.linkHint }, false)}
      {input("certifications", { maxLength: 500 }, false)}
      <label className="grid gap-2 text-[14px] text-mist">
        <span>
          {copy.message} <span className="text-ash">({copy.optional})</span>
        </span>
        <textarea name="message" rows={5} maxLength={3000} className={field} />
      </label>

      <div className="grid gap-2 text-[14px] text-mist">
        <span>{copy.cv}</span>
        <label className={cn("flex cursor-pointer items-center gap-3 border-2 border-dashed px-4 py-4 transition-colors hover:border-gold", bad("cv") ? "border-red-400" : "border-white/25")}>
          <FileUp className="h-6 w-6 shrink-0 text-gold" aria-hidden="true" />
          <span className="flex-1 text-white">{fileName || copy.cvChoose}</span>
          <input
            type="file"
            name="cv"
            required
            accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            className="sr-only"
            data-cv-input
            onChange={(e) => setFileName(e.target.files?.[0]?.name ?? "")}
          />
        </label>
        <span className="text-[13px] text-ash">{copy.cvHint}</span>
        {bad("cv") && <span className="text-[13px] text-red-300">{copy.errors.cv}</span>}
      </div>

      <label className="flex items-start gap-3 text-[14px] text-mist">
        <input type="checkbox" name="consent" required className="mt-1 h-4 w-4 accent-[#F0B82E]" data-apply-consent />
        <span>
          {copy.consent}{" "}
          <Link href="/privacy" target="_blank" className="text-gold underline underline-offset-4">
            {copy.privacy}
          </Link>
        </span>
      </label>
      {bad("consent") && <span className="text-[13px] text-red-300">{copy.errors.consent}</span>}

      <button type="submit" disabled={state.status === "sending"} className="btn-solid w-fit disabled:opacity-60" data-apply-submit>
        {state.status === "sending" ? copy.sending : copy.send}
      </button>
      {state.status === "error" && state.message && (
        <p role="alert" className="text-[15px] text-red-300">
          {state.message}
        </p>
      )}
    </form>
  );
}
