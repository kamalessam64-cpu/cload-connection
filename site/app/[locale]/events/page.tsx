import { getTranslations, setRequestLocale } from "next-intl/server";
import { EventCard } from "@/components/events/EventCard";
import { PageHero, SectionHead } from "@/components/PageHero";
import { getCurrentUser } from "@/lib/auth";
import { getEvents, getPagePhoto, isPastEvent } from "@/lib/content";
import { formatDay } from "@/lib/dates";
import { eventCardItem } from "@/lib/eventItems";
import { myRegistrations, registrationCounts } from "@/lib/repo";
import { pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "events" });
  return pageMetadata(locale, "/events", `${t("title")} | Peak Performers`, t("intro"));
}

export default async function EventsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const lang = locale === "ar" ? "ar" : "en";
  const t = await getTranslations("events");
  const user = await getCurrentUser();
  const [events, counts, mine, photo] = await Promise.all([getEvents(), registrationCounts(), user ? myRegistrations(user.id) : Promise.resolve([]), getPagePhoto("events")]);

  const upcoming = events.filter((e) => !isPastEvent(e));
  const past = events.filter((e) => isPastEvent(e)).reverse();
  const months = [...new Set(upcoming.map((e) => e.month))];
  const card = (e: (typeof events)[number]) => eventCardItem(e, t, locale, counts[e.id] ?? 0, mine.includes(e.id));

  return (
    <main>
      <PageHero photo={photo.image} alt={photo.alt[lang]} credit={photo.credit} creditUrl={photo.creditUrl} eyebrow={t("eyebrow")} title={t("title")} body={t("intro")} />

      <section className="mx-auto max-w-[1280px] px-6 py-16 md:py-20" data-upcoming>
        <SectionHead eyebrow={t("calendar")} title={t("upcoming")} />
        {upcoming.length === 0 ? (
          <p className="mt-10 text-mist" data-no-events>
            {t("none")}
          </p>
        ) : (
          months.map((m) => (
            <div key={m} className="mt-12" data-month={m}>
              <h3 className="mb-5 flex items-center gap-4 text-[14px] font-bold uppercase tracking-[0.14em] text-gold rtl:tracking-normal">
                {formatDay(m, locale, { month: "long", year: "numeric" })}
                <span className="h-px flex-1 bg-white/10" aria-hidden="true" />
              </h3>
              <div className="grid gap-4">
                {upcoming
                  .filter((e) => e.month === m)
                  .map((e) => (
                    <EventCard key={e.id} e={card(e)} />
                  ))}
              </div>
            </div>
          ))
        )}
      </section>

      {past.length > 0 && (
        <section className="border-t border-white/10 bg-navy-deep/30" data-past-events>
          <div className="mx-auto max-w-[1280px] px-6 py-16">
            <SectionHead eyebrow={t("archive")} title={t("past")} />
            <div className="mt-10 grid gap-4">
              {past.map((e) => (
                <EventCard key={e.id} e={card(e)} />
              ))}
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
