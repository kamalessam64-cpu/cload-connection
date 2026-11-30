import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHero } from "@/components/PageHero";
import { HubBrowser } from "@/components/hub/HubBrowser";
import { getArticles, getPagePhoto } from "@/lib/content";
import { HUB_KINDS, HUB_TOPICS, hubCardItem } from "@/lib/hubItems";
import { pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "hub" });
  const meta = pageMetadata(locale, "/hub", `${t("title")} | Peak Performers`, t("intro"));
  // lets feed readers find the RSS feed from the page
  return { ...meta, alternates: { ...meta.alternates, types: { "application/rss+xml": `/${locale}/hub/rss.xml` } } };
}

export default async function HubPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const lang = locale === "ar" ? "ar" : "en";
  const t = await getTranslations("hub");
  const [articles, photo] = await Promise.all([getArticles(), getPagePhoto("hub")]);
  const items = articles.map((a) => hubCardItem(a, t, locale));

  return (
    <main>
      <PageHero photo={photo.image} alt={photo.alt[lang]} credit={photo.credit} creditUrl={photo.creditUrl} eyebrow={t("eyebrow")} title={t("title")} body={t("intro")} />
      <section className="mx-auto max-w-[1280px] px-6 py-16 md:py-20">
        <HubBrowser
          items={items}
          kinds={HUB_KINDS.map((k) => ({ value: k, label: t(`kinds.${k}`) }))}
          topics={HUB_TOPICS.map((k) => ({ value: k, label: t(`topics.${k}`) }))}
          copy={{ all: t("all"), type: t("type"), topic: t("topic"), empty: t("empty"), withExam: t("withExam") }}
        />
      </section>
    </main>
  );
}
