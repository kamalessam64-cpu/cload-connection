"use client";

import { useActionState, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Download, Trash2 } from "lucide-react";
import { deleteAccountAction, type DeleteState } from "@/app/[locale]/account/actions";
import { Input, Label } from "@/components/ui/input";

/** "Your data": download a copy, or delete the account after typing the password and DELETE. */
export function YourData({ isAdmin }: { isAdmin: boolean }) {
  const t = useTranslations("account.data");
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<DeleteState, FormData>(deleteAccountAction, {});

  return (
    <section className="mt-16 border-t border-white/10 pt-10" data-your-data>
      <h2 className="athletic text-[28px] text-white rtl:text-[22px]">{t("title")}</h2>
      <p className="mt-2 max-w-[640px] text-mist">{t("intro")}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <a href="/api/account/export" download className="btn-line !min-h-[44px] !text-[14px]" data-export-data>
          <Download className="h-4 w-4" aria-hidden="true" /> {t("download")}
        </a>
        {!isAdmin && !open && (
          <button type="button" onClick={() => setOpen(true)} className="inline-flex min-h-[44px] items-center gap-2 px-3 text-[14px] font-semibold text-red-300 underline-offset-4 hover:underline" data-open-delete>
            <Trash2 className="h-4 w-4" aria-hidden="true" /> {t("delete")}
          </button>
        )}
      </div>
      {isAdmin && <p className="mt-4 text-[14px] text-ash">{t("adminNote")}</p>}

      {open && (
        <form action={action} className="mt-6 grid max-w-[520px] gap-4 border-s-4 border-red-400 bg-red-500/10 p-5" data-delete-form>
          <input type="hidden" name="locale" value={locale} />
          <p className="text-white">{t("warning")}</p>
          <ul className="list-disc ps-5 text-[14px] text-mist">
            <li>{t("removes1")}</li>
            <li>{t("removes2")}</li>
            <li>{t("removes3")}</li>
          </ul>
          <Label>
            {t("password")}
            <Input name="password" type="password" autoComplete="current-password" required aria-invalid={state.error === "password"} />
          </Label>
          <Label>
            {t("typeDelete")}
            <Input name="confirm" required autoComplete="off" aria-invalid={state.error === "confirm"} dir="ltr" data-delete-confirm />
          </Label>
          {state.error && (
            <p role="alert" className="text-[14px] text-red-200" data-delete-error>
              {t(`errors.${state.error}`)}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-4">
            <button type="submit" disabled={pending} className="inline-flex min-h-[44px] items-center bg-red-600 px-5 font-semibold text-white hover:bg-red-500 disabled:opacity-60" data-confirm-delete>
              {pending ? t("deleting") : t("confirm")}
            </button>
            <button type="button" onClick={() => setOpen(false)} className="min-h-[44px] text-[14px] text-mist hover:text-white">
              {t("cancel")}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
