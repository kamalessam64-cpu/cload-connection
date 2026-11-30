import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export const metadata = { title: "Account deleted | Peak Performers", robots: { index: false } };

export default async function DeletedPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("account.data");
  return (
    <main className="mx-auto max-w-[1280px] px-6 py-[60px] md:py-[96px]" data-account-deleted>
      <h1 className="athletic text-[44px] text-white rtl:text-[34px]">{t("deletedTitle")}</h1>
      <p className="mt-4 max-w-[560px] text-mist">{t("deletedBody")}</p>
      <Link href="/" className="btn-line mt-8">
        {t("home")}
      </Link>
    </main>
  );
}
