import { getTranslations, setRequestLocale } from "next-intl/server";
import { ForgotForm } from "@/components/ResetForms";

export const metadata = { title: "Forgot password | Peak Performers", robots: { index: false } };

export default async function ForgotPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("reset");
  return (
    <main className="mx-auto max-w-[1280px] px-6 py-[60px] md:py-[96px]">
      <h1 className="athletic text-[44px] text-white md:text-[56px] rtl:text-[34px]">{t("forgotTitle")}</h1>
      <p className="mb-10 mt-4 max-w-[520px] text-mist">{t("forgotIntro")}</p>
      <ForgotForm />
    </main>
  );
}
