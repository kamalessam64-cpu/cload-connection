import Image from "next/image";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowLeft, ArrowRight, CalendarDays, MapPin, Users } from "lucide-react";
import { DateBlock } from "@/components/events/EventCard";
import { RegisterBox } from "@/components/events/RegisterBox";
import { Link } from "@/i18n/navigation";
import { JsonLd } from "@/components/JsonLd";
import { event as eventLd } from "@/lib/structured-data";
import { getCurrentUser } from "@/lib/auth";
import { getBranches, getEvent } from "@/lib/content";
import { eventCardItem } from "@/lib/eventItems";
import { isRegistered, registrationCounts } from "@/lib/repo";
import { pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ locale: string; id: string }> };

export async function generateMetadata({ params }: Params) {
  const { locale, id } = await params;
  const e = await getEvent(id);
  if (!e) return {};
  const lang = locale === "ar" ? "ar" : "en";
  return pageMetadata(locale, `/events/${id}`, `${e.title[lang]} | Peak Performers`, e.summary[lang]);
}

export default async function EventPage({ params }: Params) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const lang = locale === "ar" ? "ar" : "en";
  const t = await getTranslations("events");
  const [event, user, counts, branches] = await Promise.all([getEvent(id), getCurrentUser(), registrationCounts(), getBranches()]);
  if (!event) notFound();
  const mine = user ? await isRegistered(user.id, event.id) : false;
  const c = eventCardItem(event, t, locale, counts[event.id] ?? 0, mine);
  const branch = branches.find((b) => b.slug === event.branch);
  const outside = event.link.startsWith("http");

  return (
    <main>
      <JsonLd data={eventLd({ ...event, title: event.title[lang], summary: event.summary[lang], venue: event.venue[lang] }, lang)} />
      <section className="photo-wash relative isolate flex min-h-[420px] items-end overflow-hidden md:min-h-[480px]">
        {event.image && <Image src={event.image} alt="" fill priority sizes="100vw" className="ken-burns -z-10 object-cover" unoptimized={event.image.startsWith("/api/")} />}
        <div className="relative z-10 mx-auto w-full max-w-[1280px] px-6 pb-14 pt-24">
          <Link href="/events" className="inline-flex items-center gap-2 text-[14px] font-semibold text-white/80 hover:text-white">
            <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            {t("back")}
          </Link>
          <div className="mt-8 flex items-end gap-6">
            <DateBlock day={c.day} month={c.month} year={c.year} past={c.past} />
            <div>
              <p className="eyebrow chev">{[c.mode, branch?.title[lang]].filter(Boolean).join(" · ")}</p>
              <h1 className="athletic mt-3 max-w-[900px] text-[46px] text-white md:text-[78px] rtl:text-[34px] rtl:md:text-[56px]">{c.title}</h1>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-[1280px] gap-12 px-6 py-16 lg:grid-cols-[1fr_380px]">
        <div>
          <p className="text-[21px] leading-relaxed text-white/90">{c.summary}</p>
          <dl className="mt-10 grid gap-6 sm:grid-cols-2">
            {c.when && (
              <div className="border-s-2 border-gold ps-4">
                <dt className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.1em] text-ash rtl:tracking-normal">
                  <CalendarDays className="h-4 w-4 text-gold" aria-hidden="true" />
                  {t("when")}
                </dt>
                <dd className="mt-1 text-[18px] text-white">{c.when}</dd>
              </div>
            )}
            {c.venue && (
              <div className="border-s-2 border-gold ps-4">
                <dt className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.1em] text-ash rtl:tracking-normal">
                  <MapPin className="h-4 w-4 text-gold" aria-hidden="true" />
                  {t("where")}
                </dt>
                <dd className="mt-1 text-[18px] text-white">{c.venue}</dd>
              </div>
            )}
          </dl>
          {branch && (
            <Link href={`/branches/${branch.slug}`} className="eyebrow chev mt-12 hover:text-gold-bright">
              {branch.title[lang]}
            </Link>
          )}
        </div>

        <aside className="h-fit border-2 border-gold/70 bg-navy-deep p-7 lg:sticky lg:top-28" data-event-box>
          {c.price && <p className={c.free ? "athletic text-[40px] text-emerald-400" : "athletic text-[40px] text-gold"}>{c.price}</p>}
          {c.seatsLine && (
            <p className={c.full ? "mt-2 flex items-center gap-2 text-red-300" : "mt-2 flex items-center gap-2 text-mist"} data-seats>
              <Users className="h-4 w-4" aria-hidden="true" />
              {c.seatsLine}
            </p>
          )}
          <div className="mt-6">
            {c.past ? (
              <p className="text-mist" data-event-ended>
                {t("ended")}
              </p>
            ) : event.link ? (
              outside ? (
                <a href={event.link} target="_blank" rel="noopener noreferrer" className="btn-solid w-full" data-register-outside>
                  {t("registerOutside")}
                </a>
              ) : (
                <Link href={event.link} className="btn-solid w-full" data-event-details>
                  {t("details")}
                  <ArrowRight className="h-5 w-5 rtl:rotate-180" aria-hidden="true" />
                </Link>
              )
            ) : (
              <RegisterBox
                eventId={event.id}
                locale={locale}
                registered={mine}
                full={c.full}
                signedIn={Boolean(user)}
                copy={{
                  register: t("register"),
                  registering: t("registering"),
                  youAreIn: t("youAreIn"),
                  cancel: t("cancel"),
                  full: t("full"),
                  signIn: t("signInToRegister"),
                  closed: t("ended"),
                  cancelled: t("cancelled"),
                }}
              />
            )}
          </div>
        </aside>
      </div>
    </main>
  );
}
