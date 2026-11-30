"use client";

import { useActionState, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { loginAction, signupAction, type AuthState } from "@/app/[locale]/account/actions";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Link } from "@/i18n/navigation";
import { JOB_TITLES } from "@/lib/people";
import { cn } from "@/lib/utils";

export function AuthForms({ next }: { next?: string }) {
  const t = useTranslations("account");
  const locale = useLocale();
  const [tab, setTab] = useState<"login" | "signup">("login");
  const [loginState, login, loginPending] = useActionState<AuthState, FormData>(loginAction, {});
  const [signupState, signup, signupPending] = useActionState<AuthState, FormData>(signupAction, {});

  const state = tab === "login" ? loginState : signupState;
  const v = tab === "signup" ? (signupState.values ?? {}) : (loginState.values ?? {});

  return (
    <div className="max-w-[460px]">
      <div className="mb-8 flex gap-2" role="tablist">
        {(["login", "signup"] as const).map((k) => (
          <button
            key={k}
            role="tab"
            aria-selected={tab === k}
            type="button"
            onClick={() => setTab(k)}
            className={cn("rounded-full px-5 py-2 text-[14px] font-semibold transition-colors", tab === k ? "bg-gold text-navy" : "border border-white/30 text-white hover:border-gold")}
          >
            {t(k === "login" ? "loginTab" : "signupTab")}
          </button>
        ))}
      </div>

      <form action={tab === "login" ? login : signup} className="grid gap-4" key={tab}>
        <input type="hidden" name="locale" value={locale} />
        {next ? <input type="hidden" name="next" value={next} /> : null}
        {tab === "signup" && (
          <Label>
            {t("name")}
            <Input name="name" autoComplete="name" required maxLength={120} defaultValue={v.name} />
          </Label>
        )}
        <Label>
          {t("email")}
          <Input name="email" type="email" autoComplete="email" required maxLength={200} defaultValue={v.email} />
        </Label>
        {tab === "signup" && (
          <>
            <Label>
              {t("phone")}
              <Input name="phone" type="tel" autoComplete="tel" inputMode="tel" required maxLength={30} placeholder="+20 100 000 0000" dir="ltr" defaultValue={v.phone} />
            </Label>
            <Label>
              {t("jobTitle")}
              <Input name="jobTitle" autoComplete="organization-title" required maxLength={80} list="job-titles" placeholder={t("jobTitlePlaceholder")} defaultValue={v.jobTitle} />
              <datalist id="job-titles">
                {JOB_TITLES.map((j) => (
                  <option key={j} value={t(`jobs.${j}`)} />
                ))}
              </datalist>
            </Label>
          </>
        )}
        <Label>
          {t("password")}
          <Input name="password" type="password" autoComplete={tab === "login" ? "current-password" : "new-password"} required minLength={tab === "signup" ? 8 : undefined} />
        </Label>
        {tab === "login" && (
          <Link href="/account/forgot" className="-mt-2 inline-flex min-h-[44px] w-fit items-center text-[14px] text-gold underline-offset-4 hover:underline" data-forgot-link>
            {t("forgot")}
          </Link>
        )}
        {tab === "signup" && (
          <>
            <p className="text-[13px] text-ash">{t("passwordHint")}</p>
            <label className="flex items-start gap-3 text-[14px] text-mist">
              <input type="checkbox" name="consent" required defaultChecked={v.consent === "on"} className="mt-1 h-4 w-4 accent-[#F0B82E]" data-consent />
              <span>
                {t.rich("consent", { link: (c) => <Link href="/privacy" target="_blank" className="text-gold underline underline-offset-4">{c}</Link> })}
              </span>
            </label>
            <label className="flex items-start gap-3 text-[14px] text-mist">
              <input type="checkbox" name="newsOk" defaultChecked={v.newsOk === "on"} className="mt-1 h-4 w-4 accent-[#F0B82E]" />
              <span>{t("newsOk")}</span>
            </label>
          </>
        )}
        <Button type="submit" disabled={loginPending || signupPending} className="w-fit">
          {t(tab === "login" ? "login" : "signup")}
        </Button>
        {state.error && (
          <p role="alert" className="text-[14px] text-red-300">
            {t(`errors.${state.error}`)}
          </p>
        )}
      </form>
    </div>
  );
}
