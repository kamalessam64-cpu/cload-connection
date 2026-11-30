import { getTranslations, setRequestLocale } from "next-intl/server";
import { NewPasswordForm } from "@/components/ResetForms";
import { Link } from "@/i18n/navigation";
import { checkResetToken } from "@/lib/password-reset";

export const dynamic = "force-dynamic";
export const metadata = { title: "Reset password | Peak Performers", robots: { index: false }, referrer: "no-referrer" };

export default async function ResetPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ token?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("reset");
  const token = String((await searchParams).token ?? "");
  const valid = (await checkResetToken(token)) !== null;
  return (
    <main className="mx-auto max-w-[1280px] px-6 py-[60px] md:py-[96px]">
      <h1 className="athletic text-[44px] text-white md:text-[56px] rtl:text-[34px]">{t("resetTitle")}</h1>
      {valid ? (
        <>
          <p className="mb-10 mt-4 max-w-[520px] text-mist">{t("resetIntro")}</p>
          <NewPasswordForm token={token} />
        </>
      ) : (
        <p className="mt-4 max-w-[520px] text-mist" data-reset-invalid>
          {t("errors.link")}{" "}
          <Link href="/account/forgot" className="text-gold underline">
            {t("askAgain")}
          </Link>
        </p>
      )}
    </main>
  );
}
