import { getTranslations, setRequestLocale } from "next-intl/server";
import { renderMarkdown } from "@/lib/markdown";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "privacy" });
  return pageMetadata(locale, "/privacy", `${t("title")} | Peak Performers`, t("intro"));
}

/** The privacy policy. Its text lives in the messages, so it can be edited in admin under All site text. */
export default async function PrivacyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("privacy");
  return (
    <main className="reader mx-auto max-w-[920px] px-6 py-14 md:py-20" data-privacy>
      <p className="eyebrow chev">Peak Performers</p>
      <h1 className="athletic mt-4 text-[48px] text-white md:text-[72px] rtl:text-[36px] rtl:md:text-[52px]">{t("title")}</h1>
      <p className="mt-4 text-[19px] text-mist">{t("intro")}</p>
      <div className="prose-peak mt-8" dangerouslySetInnerHTML={{ __html: renderMarkdown(String(t.raw("body")), locale) }} />
    </main>
  );
}
