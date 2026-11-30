"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { useFocusFirstError } from "@/lib/use-focus-first-error";

type Kind = "facility" | "corporate" | "general";
type State = { status: "idle" | "sending" | "sent" | "invalid" | "unavailable"; bad: string[] };

const field = "w-full border-2 border-white/15 bg-navy px-3 py-2.5 text-white focus:border-gold focus:outline-none aria-[invalid=true]:border-red-400";

/**
 * A request form shaped for one branch. The extra answers (facility or company, size, format, dates) are
 * written into the message, so the request lands in the admin inbox like any other inquiry, marked with its branch.
 */
export function BranchRequestForm({ branch, kind }: { branch: string; kind: Kind }) {
  const t = useTranslations("branchRequest");
  const [state, setState] = useState<State>({ status: "idle", bad: [] });
  const formRef = useRef<HTMLFormElement>(null);
  useFocusFirstError(formRef, state.bad.length ? state : null);
  const bad = (k: string) => state.bad.includes(k);

  const extra: { key: string; type?: string; options?: string[]; required?: boolean }[] =
    kind === "facility"
      ? [{ key: "organization", required: true }, { key: "city", required: true }, { key: "members", type: "number" }, { key: "need", options: ["operations", "coaches", "programming", "notSure"] }]
      : kind === "corporate"
        ? [{ key: "organization", required: true }, { key: "city" }, { key: "teamSize", type: "number", required: true }, { key: "format", options: ["onsite", "online", "either"] }, { key: "dates" }]
        : [];

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (state.status === "sending") return;
    const f = new FormData(e.currentTarget);
    const get = (k: string) => String(f.get(k) ?? "").trim();
    const missing = ["name", "email", ...extra.filter((x) => x.required).map((x) => x.key)].filter((k) => !get(k));
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(get("email")) && !missing.includes("email")) missing.push("email");
    if (missing.length) return setState({ status: "invalid", bad: missing });
    const lines = extra
      .map((x) => {
        const v = get(x.key);
        if (!v) return "";
        return `${t(`fields.${x.key}`)}: ${x.options ? t(`options.${x.key}.${v}`) : v}`;
      })
      .filter(Boolean);
    const message = [...lines, get("message") && (lines.length ? `\n${get("message")}` : get("message"))].filter(Boolean).join("\n") || t("noMessage");
    setState({ status: "sending", bad: [] });
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: get("name"), email: get("email"), phone: get("phone"), branch, message, website: get("website") }),
      });
      const json = (await res.json()) as { ok: boolean; reason?: "invalid" | "unavailable" };
      setState({ status: json.ok ? "sent" : (json.reason ?? "unavailable"), bad: [] });
    } catch {
      setState({ status: "unavailable", bad: [] });
    }
  }

  if (state.status === "sent") {
    return (
      <p role="status" className="max-w-[640px] border-s-4 border-emerald-400 bg-emerald-400/10 p-5 text-[18px] text-white" data-branch-request-sent>
        {t("sent")}
      </p>
    );
  }

  const input = (key: string, opts: { type?: string; required?: boolean; options?: string[]; autoComplete?: string } = {}) => (
    <label key={key} className="grid gap-1.5 text-[14px] text-mist">
      <span>
        {t(`fields.${key}`)} {!opts.required && <span className="text-ash">({t("optional")})</span>}
      </span>
      {opts.options ? (
        <select name={key} defaultValue="" className={field}>
          <option value="">{t("choose")}</option>
          {opts.options.map((o) => (
            <option key={o} value={o}>
              {t(`options.${key}.${o}`)}
            </option>
          ))}
        </select>
      ) : (
        <input name={key} type={opts.type ?? "text"} min={opts.type === "number" ? 1 : undefined} inputMode={opts.type === "number" ? "numeric" : undefined} autoComplete={opts.autoComplete} aria-invalid={bad(key)} className={field} />
      )}
      {bad(key) && <span className="text-[13px] text-red-300">{t("required")}</span>}
    </label>
  );

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="grid max-w-[760px] gap-4" data-branch-request={branch}>
      <div className="grid gap-4 sm:grid-cols-2">
        {input("name", { required: true, autoComplete: "name" })}
        {input("email", { type: "email", required: true, autoComplete: "email" })}
        {input("phone", { type: "tel", autoComplete: "tel" })}
        {extra.map((x) => input(x.key, x))}
      </div>
      <label className="grid gap-1.5 text-[14px] text-mist">
        <span>
          {t(kind === "general" ? "fields.messageRequired" : "fields.message")} <span className="text-ash">({t("optional")})</span>
        </span>
        <textarea name="message" rows={4} maxLength={3000} className={field} />
      </label>
      {/* honeypot: hidden from people, filled in by bots */}
      <input name="website" tabIndex={-1} autoComplete="off" className="sr-only" aria-hidden="true" />
      {(state.status === "invalid" || state.status === "unavailable") && (
        <p role="alert" className="text-[14px] text-red-300">
          {t(state.status)}
        </p>
      )}
      <button type="submit" disabled={state.status === "sending"} className="btn-solid w-fit disabled:opacity-60" data-branch-request-send>
        {state.status === "sending" ? t("sending") : t("send")}
      </button>
    </form>
  );
}
