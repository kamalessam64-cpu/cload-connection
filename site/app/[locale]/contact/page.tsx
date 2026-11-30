import { getTranslations, setRequestLocale } from "next-intl/server";
import { InquiryForm } from "@/components/InquiryForm";
import { getBranches, getPackages } from "@/lib/content";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "contact" });
  return pageMetadata(locale, "/contact", `${t("title")} | Peak Performers`, t("intro"));
}

export default async function ContactPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ branch?: string; package?: string }>;
}) {
  const { locale } = await params;
  const { branch, package: pkgId } = await searchParams;
  setRequestLocale(locale);
  const t = await getTranslations("contact");
  const branches = await getBranches();
  const pkg = pkgId ? (await getPackages()).find((p) => p.id === pkgId) : undefined;
  const initialMessage = pkg ? t("packageMessage", { name: pkg.title[locale === "ar" ? "ar" : "en"] }) : undefined;

  return (
    <main className="mx-auto max-w-[1280px] px-6 py-[60px] md:py-[96px]">
      <h1 className="text-[48px] leading-[1.1] tracking-[-1.68px] md:text-heading-lg">{t("title")}</h1>
      <p className="mb-12 mt-8 max-w-[560px] text-body text-mist">{t("intro")}</p>
      <InquiryForm initialBranch={branches.find((b) => b.slug === branch)?.slug} initialMessage={initialMessage} branches={branches.map((b) => ({ slug: b.slug, title: b.title }))} />
    </main>
  );
}
