import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { JsonLd } from "@/components/JsonLd";
import { organization, website } from "@/lib/structured-data";
import { AdaptationCurve, type CurveLabels } from "@/components/AdaptationCurve";
import { AboutSection } from "@/components/AboutSection";
import { Reveal } from "@/components/motion/Reveal";
import { IntroVideo } from "@/components/IntroVideo";
import { BranchGrid } from "@/components/BranchGrid";
import { CoachesSection } from "@/components/CoachesSection";
import { CourseCard } from "@/components/CourseCard";
import { WhyPeak } from "@/components/WhyPeak";
import { EventCard } from "@/components/events/EventCard";
import { HubCard } from "@/components/hub/HubCard";
import { PageHero, SectionHead } from "@/components/PageHero";
import { getCurrentUser } from "@/lib/auth";
import { eventCardItem } from "@/lib/eventItems";
import { hubCardItem } from "@/lib/hubItems";
import { ProofList } from "@/components/ProofList";
import { SocialProof } from "@/components/SocialProof";
import { getArticles, getBranches, getEvents, getPagePhoto, getPartners, getTestimonials, isPastEvent } from "@/lib/content";
import { cardItems } from "@/lib/courseItems";
import { listCourses, myRegistrations, registrationCounts } from "@/lib/repo";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "home" });
  return pageMetadata(locale, "", "Peak Performers", `${t("heroTitle")} ${t("heroBody")}`);
}

export const dynamic = "force-dynamic";

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const lang = locale === "ar" ? "ar" : "en";
  const t = await getTranslations("home");
  const c = await getTranslations("curve");
  const b = await getTranslations("branch");
  const ct = await getTranslations("courses");
  const ht = await getTranslations("hub");
  const et = await getTranslations("events");
  const user = await getCurrentUser();
  const [branches, courses, articles, events, photo, counts, mine] = await Promise.all([
    getBranches(),
    listCourses({ publishedOnly: true }),
    getArticles(),
    getEvents(),
    getPagePhoto("home"),
    registrationCounts(),
    user ? myRegistrations(user.id) : Promise.resolve([] as string[]),
  ]);
  const [testimonials, partners] = await Promise.all([getTestimonials(), getPartners()]);
  const upcoming = events.filter((e) => !isPastEvent(e)).slice(0, 3);
  const stats = [
    { value: t("statAthletes"), label: t("statAthletesLabel") },
    { value: String(branches.length), label: t("statBranchesLabel") },
    { value: String(courses.length), label: t("statCoursesLabel") },
  ];

  const labels: CurveLabels = {
    title: c("title"),
    hint: c("hint"),
    baseline: c("baseline"),
    phases: {
      fatigue: { name: c("fatigue.name"), text: c("fatigue.text") },
      recovery: { name: c("recovery.name"), text: c("recovery.text") },
      supercompensation: { name: c("supercompensation.name"), text: c("supercompensation.text") },
      detraining: { name: c("detraining.name"), text: c("detraining.text") },
    },
  };

  return (
    <main>
      <JsonLd data={[organization(t("mission")), website(lang)]} />
      {/* 1. hero: one main action; the second choice is a quiet text link */}
      <PageHero size="lg" photo={photo.image} alt={photo.alt[lang]} credit={photo.credit} creditUrl={photo.creditUrl} eyebrow={t("eyebrow")} title={t("heroTitle")} body={t("heroBody")}>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <Link href="/account" className="btn-solid" data-hero-primary>
            {user ? t("continueLearning") : t("joinFree")}
          </Link>
          <Link href="/courses" className="inline-flex min-h-[44px] items-center gap-2 font-semibold text-white underline-offset-4 hover:underline" data-hero-secondary>
            {t("exploreCourses")}
            <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          </Link>
          {photo.video && <IntroVideo value={photo.video} poster={photo.image} title={t("heroTitle")} watchLabel={t("watchVideo")} closeLabel={t("closeVideo")} />}
        </div>
        <dl className="mt-10 grid max-w-[720px] grid-cols-3 gap-4 border-t border-white/20 pt-6" data-hero-stats>
          {stats.map((x) => (
            <div key={x.label}>
              <dt className="sr-only">{x.label}</dt>
              <dd>
                <span className="athletic block text-[44px] text-gold md:text-[64px] rtl:text-[36px] rtl:md:text-[48px]" dir="ltr">{x.value}</span>
                <span className="mt-1 block text-[13px] font-semibold uppercase tracking-[0.08em] text-white/80 rtl:tracking-normal md:text-[14px]">{x.label}</span>
              </dd>
            </div>
          ))}
        </dl>
      </PageHero>

      {/* 2. the four branches: the main way into the site */}
      <section id="branches" className="scroll-mt-8 py-[60px] md:py-[100px]">
        <SectionHead className="mx-auto mb-12 max-w-[1280px] px-6" eyebrow={t("branchesEyebrow")} title={t("branchesTitle")} />
        <BranchGrid
          items={branches.map((x) => ({
            slug: x.slug,
            title: x.title[lang],
            summary: x.summary[lang],
            status: b("soonChip"),
            soon: x.status !== "live",
            photo: x.photo,
            photoAlt: x.photoAlt[lang],
            cta: b("explore"),
          }))}
        />
      </section>

      {/* 3. three featured courses */}
      <section className="mx-auto max-w-[1280px] px-6 py-[60px] md:py-[100px]" data-home-courses>
        <SectionHead className="mb-12" eyebrow={t("coursesEyebrow")} title={ct("title")} action={<TextLink href="/courses">{ct("viewAll")}</TextLink>} />
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {cardItems(courses, ct, locale)
            .slice(0, 3)
            .map((i) => (
              <CourseCard key={i.slug} item={i} />
            ))}
        </div>
      </section>

      {/* 4. proof before any ask: real work, dated, linked to the post */}
      <ProofList
        title={t("proofTitle")}
        items={branches.flatMap((x) => x.proof.map((p) => ({ ...p, branch: x.title[lang] })))}
      />

      <SocialProof testimonials={testimonials} partners={partners} lang={lang} />

      {/* 5. why Peak: the science, the method and the people, with no buttons competing */}
      <section className="bg-gold text-navy" data-mission>
        <div className="mx-auto grid max-w-[1280px] items-center gap-10 px-6 py-14 md:grid-cols-[1.1fr_1fr] md:py-16">
          <div>
            <p className="athletic text-[34px] md:text-[46px] rtl:text-[26px] rtl:md:text-[34px]">{t("mission")}</p>
            <Link href="/science" className="mt-6 inline-flex min-h-[44px] items-center gap-2 font-bold uppercase tracking-[0.08em] underline-offset-4 hover:underline rtl:tracking-normal">
              {t("missionCta")}
              <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            </Link>
          </div>
          <div className="rounded-[4px] bg-navy p-5 text-white">
            <AdaptationCurve labels={labels} />
          </div>
        </div>
      </section>
      <Reveal>
        <AboutSection />
      </Reveal>
      <Reveal>
        <WhyPeak />
      </Reveal>
      <Reveal>
        <CoachesSection />
      </Reveal>

      {/* 6. from the hub: two articles and the next event */}
      {(articles.length > 0 || upcoming.length > 0) && (
        <section className="slash-top bg-navy-deep" data-home-hub>
          <div className="mx-auto max-w-[1280px] px-6 pb-20 pt-24">
            <SectionHead eyebrow={t("hubEyebrow")} title={t("hubTitle")} action={<TextLink href="/hub">{t("hubCta")}</TextLink>} />
            <div className="mt-12 grid gap-6 lg:grid-cols-[1fr_1fr_1.1fr]">
              {articles.slice(0, 2).map((a) => (
                <HubCard key={a.id} item={hubCardItem(a, ht, locale)} />
              ))}
              <div data-home-events>
                <p className="eyebrow chev mb-4">{t("eventsEyebrow")}</p>
                {upcoming[0] ? <EventCard e={eventCardItem(upcoming[0], et, locale, counts[upcoming[0].id] ?? 0, mine.includes(upcoming[0].id))} /> : <p className="text-mist">{t("noEvents")}</p>}
                <TextLink href="/events" className="mt-4">
                  {t("eventsCta")}
                </TextLink>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 7. final call: the same promise and the same button as the hero */}
      <section className="photo-wash relative isolate overflow-hidden" data-home-member>
        <Image src="/photos/x7plus.webp" alt="" fill sizes="100vw" className="-z-10 object-cover" />
        <div className="relative z-10 mx-auto max-w-[1280px] px-6 py-24 md:py-32">
          <p className="eyebrow chev">{t("memberEyebrow")}</p>
          <h2 className="athletic mt-4 max-w-[760px] text-[52px] text-white md:text-[84px] rtl:text-[38px] rtl:md:text-[58px]">{t("memberTitle")}</h2>
          <p className="mt-6 max-w-[560px] text-[19px] text-white/90">{t("memberBody")}</p>
          <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link href="/account" className="btn-solid" data-final-primary>
              {user ? t("continueLearning") : t("joinFree")}
            </Link>
            <TextLink href="/contact" className="text-white">
              {t("closingTitle")}
            </TextLink>
          </div>
        </div>
      </section>
    </main>
  );
}

/** A quiet secondary link (the page's one main button stays the gold one). */
function TextLink({ href, children, className = "" }: { href: string; children: React.ReactNode; className?: string }) {
  return (
    <Link href={href} className={`inline-flex min-h-[44px] items-center gap-2 font-semibold text-gold underline-offset-4 hover:underline ${className}`}>
      {children}
      <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
    </Link>
  );
}
