import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowRight, BarChart3, Check, ChevronDown, ClipboardCheck, ClipboardList, Dumbbell, LineChart, Salad, Users } from "lucide-react";
import { IntroVideo } from "@/components/IntroVideo";
import { PageHero, SectionHead } from "@/components/PageHero";
import { DealBadge, PriceTag } from "@/components/PriceTag";
import { Link } from "@/i18n/navigation";
import { JsonLd } from "@/components/JsonLd";
import { faqPage } from "@/lib/structured-data";
import { getCurrentUser } from "@/lib/auth";
import { coachOf } from "@/lib/coaching-repo";
import { getFaq, getPackages, getPagePhoto } from "@/lib/content";
import { priceView } from "@/lib/courseItems";
import { libraryCount } from "@/lib/exercises";
import { pageMetadata } from "@/lib/seo";
import { startCoachingAction } from "./actions";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "coaching" });
  return pageMetadata(locale, "/coaching", `${t("title")} | Peak Performers`, t("intro"));
}

/** Online Coaching: what clients get, how it works, and the way in for coaches. */
export default async function CoachingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const lang = locale === "ar" ? "ar" : "en";
  const t = await getTranslations("coaching");
  const user = await getCurrentUser();
  const [photo, myCoach, packages] = await Promise.all([getPagePhoto("coaching"), user ? coachOf(user.id) : Promise.resolve(undefined), getPackages()]);
  const faq = await getFaq(lang);
  const ct = await getTranslations("courses");
  const isCoach = user?.role === "coach" || user?.role === "admin";

  const steps = ["apply", "program", "train", "progress"] as const;
  const offers = [
    { key: "training", icon: Dumbbell, soon: false },
    { key: "nutrition", icon: Salad, soon: false },
    { key: "checkins", icon: ClipboardCheck, soon: false },
    { key: "tracking", icon: LineChart, soon: false },
  ] as const;
  const tools = [
    { key: "builder", icon: ClipboardList },
    { key: "library", icon: Dumbbell },
    { key: "clients", icon: Users },
    { key: "logs", icon: BarChart3 },
  ] as const;

  // the same main action in the hero and in the final call (the final one is marked for tests)
  const mainAction = (final: boolean) =>
    myCoach ? (
      <Link href="/train" className="btn-solid" {...(final ? { "data-final-continue": true } : { "data-coaching-continue": true })}>
        {t("continue")}
      </Link>
    ) : (
      <form action={startCoachingAction.bind(null, locale)}>
        <button type="submit" className="btn-solid" {...(final ? { "data-final-start": true } : { "data-coaching-start": true })}>
          {t("start")}
        </button>
      </form>
    );
  const startButton = mainAction(false);

  return (
    <main>
      <JsonLd data={faqPage(faq.map((q) => ({ question: q.question[lang], answer: q.answer[lang] })))} />
      {/* 1. hero: one main action, a quiet link to the packages */}
      <PageHero photo={photo.image} alt={photo.alt[lang]} credit={photo.credit} creditUrl={photo.creditUrl} eyebrow={t("eyebrow")} title={t("title")} body={t("intro")}>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          {startButton}
          <Link href={packages.length ? "/coaching#packages" : "/coaching#how"} className="inline-flex min-h-[44px] items-center gap-2 font-semibold text-white underline-offset-4 hover:underline" data-hero-secondary>
            {packages.length ? t("seePackages") : t("howEyebrow")}
            <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          </Link>
          {photo.video && <IntroVideo value={photo.video} poster={photo.image} title={t("title")} watchLabel={t("watchVideo")} closeLabel={t("closeVideo")} />}
        </div>
      </PageHero>

      {/* 2. how it works */}
      <section id="how" className="mx-auto max-w-[1280px] scroll-mt-24 px-6 py-16 md:py-20">
        <SectionHead eyebrow={t("howEyebrow")} title={t("howTitle")} />
        <ol className="mt-10 grid gap-6 md:grid-cols-4">
          {steps.map((s, i) => (
            <li key={s} className="border-t-4 border-gold bg-navy-deep p-6">
              <span className="athletic text-[48px] text-gold">{i + 1}</span>
              <p className="athletic mt-2 text-[26px] text-white rtl:text-[22px]">{t(`steps.${s}.title`)}</p>
              <p className="mt-2 text-mist">{t(`steps.${s}.body`)}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* 3. packages and prices */}
      <section id="packages" className="slash-top scroll-mt-24 bg-navy-deep">
        <div className="mx-auto max-w-[1280px] px-6 pb-20 pt-24">
          {packages.length > 0 ? (
            <div data-packages>
              <SectionHead eyebrow={t("packagesEyebrow")} title={t("packagesTitle")} />
              <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {packages.map((p) => {
                  const price = priceView({ free: false, priceEgp: p.priceEgp, discountPercent: p.discountPercent, discountEnds: p.discountEnds }, ct, locale);
                  return (
                    <div key={p.id} className={`relative flex flex-col border-t-4 bg-navy p-7 ${p.featured ? "border-gold" : "border-white/20"}`} data-package={p.id}>
                      <div className="absolute end-4 top-4 flex items-center gap-2">
                        {p.featured && <span className="bg-gold px-2 py-0.5 text-[12px] font-bold uppercase text-navy">{t("popular")}</span>}
                        <DealBadge price={price} />
                      </div>
                      <p className="athletic pe-24 text-[28px] text-white rtl:text-[22px]">{p.title[lang]}</p>
                      {p.summary[lang] && <p className="mt-2 text-mist">{p.summary[lang]}</p>}
                      <div className="mt-5">
                        {price.kind === "none" ? <p className="text-[18px] text-white">{t("askForPrice")}</p> : <PriceTag price={price} />}
                        {price.kind !== "none" && <p className="mt-1 text-[13px] text-ash">{t(`period.${p.period || "month"}`)}</p>}
                      </div>
                      {p.includes[lang].length > 0 && (
                        <ul className="mt-5 grid gap-2 text-[15px] text-white">
                          {p.includes[lang].map((x) => (
                            <li key={x} className="flex gap-2">
                              <Check className="mt-1 h-4 w-4 shrink-0 text-gold" aria-hidden="true" /> {x}
                            </li>
                          ))}
                        </ul>
                      )}
                      <div className="mt-auto pt-7">
                        <Link href={`/contact?branch=coaching&package=${encodeURIComponent(p.id)}`} className={p.featured ? "btn-solid" : "btn-line"} data-request-package>
                          {t("requestPackage")}
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
              <p className="mt-6 text-[13px] text-ash">{t("packagesNote")}</p>
            </div>
          ) : (
            <div data-no-packages>
              <SectionHead eyebrow={t("packagesEyebrow")} title={t("packagesTitle")} />
              <p className="mt-6 text-[18px] text-mist">
                {t("prices")}{" "}
                <Link href="/contact?branch=coaching" className="text-gold underline underline-offset-4">
                  {t("askPrices")}
                </Link>
              </p>
            </div>
          )}
        </div>
      </section>

      {/* 4. what is in the app */}
      <section className="mx-auto max-w-[1280px] px-6 py-20" data-app-features>
        <SectionHead eyebrow={t("offerEyebrow")} title={t("offerTitle")} />
        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {offers.map((o) => (
            <div key={o.key} className="border border-white/10 bg-navy-deep p-7">
              <o.icon className="h-9 w-9 text-gold" aria-hidden="true" />
              <p className="athletic mt-4 text-[26px] text-white rtl:text-[22px]">{t(`offers.${o.key}.title`)}</p>
              <p className="mt-2 text-mist">{t(`offers.${o.key}.body`)}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 5. questions (only the ones the admin has answered) */}
      {faq.length > 0 && (
        <section className="mx-auto max-w-[900px] px-6 pb-20" data-faq>
          <SectionHead eyebrow={t("faqEyebrow")} title={t("faqTitle")} />
          <div className="mt-8 grid gap-3">
            {faq.map((q) => (
              <details key={q.id} className="group border border-white/10 bg-navy-deep" data-faq-item={q.id}>
                <summary className="flex min-h-[56px] items-center justify-between gap-4 px-5 py-3 text-[18px] font-semibold text-white">
                  {q.question[lang]}
                  <ChevronDown className="h-5 w-5 shrink-0 text-gold transition-transform group-open:rotate-180" aria-hidden="true" />
                </summary>
                <p className="whitespace-pre-line px-5 pb-5 text-mist">{q.answer[lang]}</p>
              </details>
            ))}
          </div>
        </section>
      )}

      {/* 6. final call: the same button as the hero */}
      <section className="bg-gold text-navy" data-coaching-final>
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-6 px-6 py-14">
          <p className="athletic max-w-[720px] text-[34px] md:text-[44px] rtl:text-[26px] rtl:md:text-[34px]">{t("finalTitle")}</p>
          <div className="[&_.btn-solid]:!border-navy [&_.btn-solid]:!bg-navy [&_.btn-solid]:!text-white">{mainAction(true)}</div>
        </div>
      </section>

      {/* 7. for coaches: a different audience, so a quieter button */}
      <section className="mx-auto grid max-w-[1280px] items-start gap-10 px-6 py-20 lg:grid-cols-[1fr_1.2fr]" data-for-coaches>
        <div>
          <SectionHead eyebrow={t("coachesEyebrow")} title={t("coachesTitle")} />
          <p className="mt-6 text-[18px] text-mist">{t("coachesBody")}</p>
          <Link href={isCoach ? "/coach" : "/coaching/coach-apply"} className="btn-line mt-8" data-coach-cta>
            {isCoach ? t("coachDashboard") : t("forCoachesCta")}
          </Link>
        </div>
        <ul className="grid gap-4 sm:grid-cols-2">
          {tools.map((x) => (
            <li key={x.key} className="border border-white/10 bg-navy-deep p-6">
              <x.icon className="h-7 w-7 text-gold" aria-hidden="true" />
              <p className="mt-3 text-[18px] font-semibold text-white">{t(`tools.${x.key}.title`)}</p>
              <p className="mt-1 text-[15px] text-mist">{t(`tools.${x.key}.body`, { n: libraryCount().toLocaleString(locale === "ar" ? "ar-EG" : "en-US") })}</p>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
