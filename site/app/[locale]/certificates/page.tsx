import { redirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getCertificateByCode } from "@/lib/repo";
import { pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "certificate" });
  return pageMetadata(locale, "/certificates", `${t("verifyTitle")} | Peak Performers`, t("verifyIntro"));
}

export default async function VerifyPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ code?: string }> }) {
  const { locale } = await params;
  const { code } = await searchParams;
  setRequestLocale(locale);
  const t = await getTranslations("certificate");
  const cleaned = (code ?? "").trim().toUpperCase();
  const found = cleaned ? await getCertificateByCode(cleaned) : undefined;
  if (found) redirect(`/${locale}/certificates/${found.code}`);

  return (
    <main className="mx-auto max-w-[720px] px-6 py-[60px] md:py-[96px]">
      <h1 className="text-[40px] leading-tight tracking-[-1.4px]">{t("verifyTitle")}</h1>
      <p className="mb-8 mt-4 text-mist">{t("verifyIntro")}</p>
      <form method="get" className="flex flex-wrap gap-3">
        <Input name="code" defaultValue={code ?? ""} placeholder="PP-XXXX-XXXX" className="max-w-[320px] uppercase tracking-[0.1em]" aria-label={t("id")} required />
        <Button type="submit">{t("verifyButton")}</Button>
      </form>
      {cleaned && !found && <p role="alert" data-not-found className="mt-6 text-red-300">{t("notFound")}</p>}
    </main>
  );
}
