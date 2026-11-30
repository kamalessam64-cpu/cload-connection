import { getTranslations, setRequestLocale } from "next-intl/server";
import { ReferenceOrgs } from "@/components/ReferenceOrgs";
import { getScience } from "@/lib/content";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "science" });
  return pageMetadata(locale, "/science", `${t("title")} | Peak Performers`, t("intro"));
}

export default async function SciencePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const lang = locale === "ar" ? "ar" : "en";
  const t = await getTranslations("science");
  const entries = await getScience(process.env.NODE_ENV === "production");

  return (
    <main className="mx-auto max-w-[1280px] px-6 py-[60px] md:py-[96px]">
      <h1 className="text-[48px] leading-[1.1] tracking-[-1.68px] md:text-heading-lg">{t("title")}</h1>
      <p className="mt-8 max-w-[560px] text-body text-mist">{t("intro")}</p>
      {entries.length === 0 ? (
        <p className="mt-12 text-body text-ash">{t("empty")}</p>
      ) : (
        <ul className="mt-12 space-y-10">
          {entries.map((e) => (
            <li key={e.id} className="max-w-[640px]">
              <h2 className="text-[24px]">{e.principle[lang]}</h2>
              <p className="mt-3 text-mist">{e.mechanism[lang]}</p>
              <p className="mt-3 text-[14px] text-ash">
                {e.citation ? (e.url ? <a href={e.url} target="_blank" rel="noopener noreferrer" className="underline-offset-4 hover:text-white hover:underline">{e.citation}</a> : e.citation) : "TODO(content)"}
              </p>
            </li>
          ))}
        </ul>
      )}
      <ReferenceOrgs />
    </main>
  );
}
