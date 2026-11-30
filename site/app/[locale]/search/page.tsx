import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowRight } from "lucide-react";
import { PageHero } from "@/components/PageHero";
import { Link } from "@/i18n/navigation";
import { getArticles, getBranches, getEvents, getPagePhoto } from "@/lib/content";
import { formatDay } from "@/lib/dates";
import { listCourses } from "@/lib/repo";
import { search, type SearchEntry, type SearchKind } from "@/lib/search";
import { pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "search" });
  return { ...pageMetadata(locale, "/search", `${t("title")} | Peak Performers`, t("intro")), robots: { index: false } };
}

/** Everything a visitor can find: courses, hub items, events, branches and the main pages, in both languages. */
async function entries(locale: string): Promise<SearchEntry[]> {
  const lang = locale === "ar" ? "ar" : "en";
  const other = lang === "ar" ? "en" : "ar";
  const t = await getTranslations({ locale, namespace: "nav" });
  const [courses, articles, events, branches] = await Promise.all([listCourses({ publishedOnly: true }), getArticles(), getEvents(), getBranches()]);
  return [
    ...courses.map((c) => ({ kind: "course" as const, href: `/courses/${c.slug}`, title: c.title[lang], summary: c.summary[lang], keywords: `${c.title[other]} ${c.summary[other]} ${c.audience.en} ${c.audience.ar}` })),
    ...articles.map((a) => ({ kind: "article" as const, href: `/hub/${a.id}`, title: a.title[lang], summary: a.summary[lang], keywords: `${a.title[other]} ${a.summary[other]} ${a.body.en} ${a.body.ar} ${a.topic} ${a.author}`, date: formatDay(a.date, locale) })),
    ...events.map((e) => ({ kind: "event" as const, href: `/events/${e.id}`, title: e.title[lang], summary: e.summary[lang], keywords: `${e.title[other]} ${e.summary[other]} ${e.venue.en} ${e.venue.ar} ${e.mode}`, date: formatDay(e.month, locale, { month: "long", year: "numeric" }) })),
    ...branches.map((b) => ({ kind: "branch" as const, href: `/branches/${b.slug}`, title: b.title[lang], summary: b.summary[lang], keywords: `${b.title[other]} ${b.summary[other]}` })),
    { kind: "page", href: "/careers", title: t("careers"), summary: t("careersDesc"), keywords: "careers jobs hiring apply cv وظائف توظيف تقديم شغل" },
    { kind: "page", href: "/events", title: t("events"), summary: t("eventsDesc"), keywords: "events calendar workshops فعاليات ورش" },
    { kind: "page", href: "/hub", title: t("hub"), summary: t("hubDesc"), keywords: "articles videos downloads مقالات فيديوهات" },
    { kind: "page", href: "/certificates", title: t("certificates"), summary: t("certificatesDesc"), keywords: "certificate verify شهادة تحقق" },
    { kind: "page", href: "/science", title: t("science"), summary: t("scienceDesc"), keywords: "science research علم" },
    { kind: "page", href: "/contact", title: t("contact"), summary: t("contactDesc"), keywords: "contact email inquiry تواصل" },
  ];
}

export default async function SearchPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ q?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const lang = locale === "ar" ? "ar" : "en";
  const q = String((await searchParams).q ?? "").slice(0, 120);
  const t = await getTranslations("search");
  const [all, photo] = await Promise.all([entries(locale), getPagePhoto("search")]);
  const results = search(all, q);
  const kinds: SearchKind[] = ["course", "article", "event", "branch", "page"];

  return (
    <main>
      <PageHero photo={photo.image} alt={photo.alt[lang]} credit={photo.credit} creditUrl={photo.creditUrl} eyebrow={t("eyebrow")} title={q ? t("resultsFor", { q }) : t("title")}>
        <form action={`/${locale}/search`} role="search" className="flex max-w-[680px] items-stretch border-2 border-white/30 bg-navy/60 backdrop-blur focus-within:border-gold">
          <input name="q" type="search" defaultValue={q} aria-label={t("title")} placeholder={t("placeholder")} className="min-w-0 flex-1 bg-transparent px-4 py-3 text-[18px] font-normal text-white outline-none placeholder:text-ash" data-search-page-input />
          <button type="submit" className="btn-solid !min-h-0 !border-0">
            {t("go")}
          </button>
        </form>
      </PageHero>

      <section className="mx-auto max-w-[1080px] px-6 py-14" data-search-results={results.length}>
        {q && <p className="mb-8 text-[15px] text-ash">{t("count", { n: results.length })}</p>}
        {q && results.length === 0 && <p className="text-[18px] text-mist">{t("none")}</p>}
        {kinds.map((k) => {
          const list = results.filter((r) => r.kind === k);
          if (!list.length) return null;
          return (
            <div key={k} className="mb-12">
              <h2 className="eyebrow chev">{t(`kinds.${k}`)}</h2>
              <ul className="mt-4 divide-y divide-white/10 border-y border-white/10">
                {list.map((r) => (
                  <li key={r.href}>
                    <Link href={r.href} data-search-result={r.href} className="group flex items-center gap-6 py-5">
                      <span className="flex-1">
                        <span className="block text-[20px] font-semibold text-white group-hover:text-gold">{r.title}</span>
                        <span className="mt-1 line-clamp-2 block text-[15px] text-mist">{r.summary}</span>
                        {r.date && <span className="mt-1 block text-[13px] text-ash">{r.date}</span>}
                      </span>
                      <ArrowRight className="h-5 w-5 shrink-0 text-gold transition-transform group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </section>
    </main>
  );
}
