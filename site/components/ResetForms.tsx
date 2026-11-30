"use client";

import { useActionState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { requestResetAction, resetPasswordAction, type ForgotState, type ResetState } from "@/app/[locale]/account/actions";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Link } from "@/i18n/navigation";

/** Step 1: ask for a reset link. The answer is the same whether or not the email has an account. */
export function ForgotForm() {
  const t = useTranslations("reset");
  const [state, action, pending] = useActionState<ForgotState, FormData>(requestResetAction, {});
  if (state.sent) {
    return (
      <p role="status" className="max-w-[520px] border-s-4 border-emerald-400 bg-emerald-400/10 p-5 text-white" data-reset-sent>
        {t("sent")}
      </p>
    );
  }
  return (
    <form action={action} className="grid max-w-[460px] gap-4" data-forgot-form>
      <Label>
        {t("email")}
        <Input name="email" type="email" autoComplete="email" required aria-invalid={state.error === "email"} />
      </Label>
      {state.error && (
        <p role="alert" className="text-[14px] text-red-300">
          {t(`errors.${state.error}`)}
        </p>
      )}
      <Button type="submit" disabled={pending}>
        {pending ? t("sending") : t("send")}
      </Button>
      <Link href="/account" className="inline-flex min-h-[44px] items-center text-[14px] text-gold underline-offset-4 hover:underline">
        {t("backToSignIn")}
      </Link>
    </form>
  );
}

/** Step 2: choose a new password from the emailed link. */
export function NewPasswordForm({ token }: { token: string }) {
  const t = useTranslations("reset");
  const locale = useLocale();
  const [state, action, pending] = useActionState<ResetState, FormData>(resetPasswordAction, {});
  return (
    <form action={action} className="grid max-w-[460px] gap-4" data-new-password-form>
      <input type="hidden" name="token" value={token} />
      <input type="hidden" name="locale" value={locale} />
      <Label>
        {t("newPassword")}
        <Input name="password" type="password" autoComplete="new-password" required minLength={8} aria-invalid={state.error === "weak"} />
      </Label>
      <Label>
        {t("confirm")}
        <Input name="confirm" type="password" autoComplete="new-password" required minLength={8} aria-invalid={state.error === "match"} />
      </Label>
      <p className="text-[13px] text-ash">{t("hint")}</p>
      {state.error && (
        <p role="alert" className="text-[14px] text-red-300" data-reset-error>
          {t(`errors.${state.error}`)}{" "}
          {state.error === "link" && (
            <Link href="/account/forgot" className="text-gold underline">
              {t("askAgain")}
            </Link>
          )}
        </p>
      )}
      <Button type="submit" disabled={pending}>
        {pending ? t("saving") : t("save")}
      </Button>
    </form>
  );
}
