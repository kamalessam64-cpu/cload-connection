"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";

type State = "idle" | "sending" | "sent" | "invalid" | "unavailable";

const field =
  "w-full rounded-[24px] bg-navy-deep px-5 py-4 text-white placeholder:text-ash outline-none focus:ring-1 focus:ring-gold";

export function InquiryForm({ initialBranch, initialMessage, branches }: { initialBranch?: string; initialMessage?: string; branches: { slug: string; title: { ar: string; en: string } }[] }) {
  const t = useTranslations("contact");
  const lang = useLocale() === "ar" ? "ar" : "en";
  const [state, setState] = useState<State>("idle");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (state === "sending") return;
    const f = new FormData(e.currentTarget);
    setState("sending");
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(Object.fromEntries(f)),
      });
      const json = (await res.json()) as { ok: boolean; reason?: "invalid" | "unavailable" };
      setState(json.ok ? "sent" : (json.reason ?? "unavailable"));
    } catch {
      setState("unavailable");
    }
  }

  if (state === "sent") {
    return <p role="status" className="text-body text-mist">{t("sent")}</p>;
  }

  return (
    <form onSubmit={onSubmit} className="grid max-w-[560px] gap-4" noValidate>
      <label className="grid gap-2 text-[14px] text-mist">
        {t("name")}
        <input name="name" required maxLength={120} autoComplete="name" className={field} />
      </label>
      <label className="grid gap-2 text-[14px] text-mist">
        {t("email")}
        <input name="email" type="email" required maxLength={200} autoComplete="email" className={field} />
      </label>
      <label className="grid gap-2 text-[14px] text-mist">
        {t("phone")}
        <input name="phone" type="tel" maxLength={30} autoComplete="tel" inputMode="tel" dir="ltr" placeholder="+20 100 000 0000" className={field} />
      </label>
      <label className="grid gap-2 text-[14px] text-mist">
        {t("branch")}
        <select name="branch" defaultValue={initialBranch ?? "coaching"} className={field}>
          {branches.map((b) => (
            <option key={b.slug} value={b.slug}>{b.title[lang]}</option>
          ))}
        </select>
      </label>
      <label className="grid gap-2 text-[14px] text-mist">
        {t("message")}
        <textarea name="message" required maxLength={4000} rows={5} defaultValue={initialMessage} className={field} />
      </label>
      {/* honeypot: hidden from people, filled by bots */}
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      <button
        type="submit"
        disabled={state === "sending"}
        className="w-fit rounded-[24px] bg-gold px-8 py-[14px] text-[14px] font-semibold uppercase tracking-[0.025em] text-navy transition-colors hover:bg-gold-bright disabled:opacity-50"
      >
        {state === "sending" ? t("sending") : t("send")}
      </button>
      {state === "invalid" && <p role="alert" className="text-mist">{t("invalid")}</p>}
      {state === "unavailable" && <p role="alert" className="text-mist">{t("unavailable")}</p>}
    </form>
  );
}
