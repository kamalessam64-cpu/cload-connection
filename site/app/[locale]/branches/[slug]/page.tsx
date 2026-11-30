import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { BranchPhoto } from "@/components/BranchPhoto";
import { PillButton } from "@/components/PillButton";
import { Link } from "@/i18n/navigation";
import { getBranchDetail, getBranches, getPartners, getTestimonials, type BranchDetailView, type PartnerView, type TestimonialView } from "@/lib/content";
import { SocialProof } from "@/components/SocialProof";
import { BranchRequestForm } from "@/components/BranchRequestForm";
import { SectionHead } from "@/components/PageHero";
import { ArrowRight, Check, ExternalLink, Quote } from "lucide-react";
import Image from "next/image";
import { CoachesSection } from "@/components/CoachesSection";
import { MethodSeries } from "@/components/MethodSeries";
import { ProofList } from "@/components/ProofList";
import { pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  const b = (await getBranches()).find((x) => x.slug === slug);
  if (!b) return {};
  const lang = locale === "ar" ? "ar" : "en";
  return pageMetadata(locale, `/branches/${slug}`, `${b.title[lang]} | Peak Performers`, b.summary[lang]);
}

export default async function BranchPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const branches = await getBranches();
  const branch = branches.find((x) => x.slug === slug);
  if (!branch) notFound();
  const lang = locale === "ar" ? "ar" : "en";
  const t = await getTranslations("branch");
  const others = branches.filter((b) => b.slug !== branch.slug);
  const detail = await getBranchDetail(branch.slug);
  if (detail) {
    const [testimonials, partners] = await Promise.all([getTestimonials(branch.slug), getPartners(branch.slug)]);
    return <BranchDetailPage branch={branch} detail={detail} others={others} lang={lang} t={t} social={{ testimonials, partners }} />;
  }

  return (
    <main>
      <section className="mx-auto grid max-w-[1280px] items-center gap-10 px-6 py-[60px] md:grid-cols-[1.2fr_1fr] md:py-[96px]">
        <div>
          <h1 className="text-[44px] leading-[1.05] tracking-[-1.8px] md:text-heading-lg">{branch.title[lang]}</h1>
          <p className="mt-8 max-w-[560px] text-[22px] leading-relaxed text-white">{branch.summary[lang]}</p>
          <p className="mt-6 max-w-[560px] text-mist">{t(`status.${branch.status}`)}</p>
          <div className="mt-10 flex flex-wrap items-center gap-4">
            {branch.slug === "coaching" ? (
              <>
                <PillButton href="/coaching">{t("openCoaching")}</PillButton>
                <Link href={`/contact?branch=${branch.slug}`} className="inline-flex min-h-[44px] items-center font-semibold text-white underline-offset-4 hover:underline">
                  {t("inquire")}
                </Link>
              </>
            ) : (
              <PillButton href={`/contact?branch=${branch.slug}`}>{t("inquire")}</PillButton>
            )}
          </div>
        </div>
        <BranchPhoto src={branch.photo} alt={branch.photoAlt[lang]} credit={branch.photoCredit} />
      </section>

      <ProofList title={t("proofTitle")} items={branch.proof} />

      {branch.slug === "academy" && (
        <>
          <MethodSeries />
          <CoachesSection />
        </>
      )}

      <section className="mx-auto max-w-[1280px] px-6 pb-[60px] pt-8">
        <p className="mb-6 text-ash">{t("others")}</p>
        <ul className="flex flex-wrap gap-x-10 gap-y-4">
          {others.map((b) => (
            <li key={b.slug}>
              <Link href={`/branches/${b.slug}`} className="text-[26px] text-white/60 transition-colors hover:text-white">
                {b.title[lang]}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}

type Branch = Awaited<ReturnType<typeof getBranches>>[number];
type T = Awaited<ReturnType<typeof getTranslations<"branch">>>;

/** "Name: description" lines from admin become a title and a sentence. */
const splitService = (line: string) => {
  const i = line.search(/[:：]/);
  const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
  return i > 0 ? { name: line.slice(0, i).trim(), body: cap(line.slice(i + 1).trim()) } : { name: line.trim(), body: "" };
};

/**
 * Facilities and Corporate: the promise and one main button, the services, how it works, a real story,
 * the published work, and a request form shaped for that branch.
 */
function BranchDetailPage({ branch, detail: d, others, lang, t, social }: { branch: Branch; detail: BranchDetailView; others: Branch[]; lang: "ar" | "en"; t: T; social: { testimonials: TestimonialView[]; partners: PartnerView[] } }) {
  const services = d.services[lang].map(splitService);
  const steps = d.steps[lang];
  const hasStory = Boolean(d.story[lang] || d.storyTitle[lang]);
  return (
    <main data-branch-detail={branch.slug}>
      <section className="mx-auto grid max-w-[1280px] items-center gap-10 px-6 py-[60px] md:grid-cols-[1.2fr_1fr] md:py-[96px]">
        <div>
          <p className="eyebrow chev">{branch.title[lang]}</p>
          <h1 className="athletic mt-4 text-[48px] leading-[1.02] text-white md:text-[72px] rtl:text-[38px] rtl:md:text-[54px]">{d.heroTitle[lang]}</h1>
          {d.heroBody[lang] && <p className="mt-6 max-w-[580px] text-[20px] leading-relaxed text-white/90">{d.heroBody[lang]}</p>}
          <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3">
            <a href="#request" className="btn-solid" data-branch-cta>
              {d.cta[lang] || t("inquire")}
            </a>
            {hasStory && (
              <a href="#story" className="inline-flex min-h-[44px] items-center gap-2 font-semibold text-white underline-offset-4 hover:underline">
                {t("seeStory")}
                <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
        <BranchPhoto src={branch.photo} alt={branch.photoAlt[lang]} credit={branch.photoCredit} />
      </section>

      {services.length > 0 && (
        <section className="slash-top bg-navy-deep" data-branch-services>
          <div className="mx-auto max-w-[1280px] px-6 pb-20 pt-24">
            <SectionHead eyebrow={t("servicesEyebrow")} title={t("servicesTitle")} />
            <ul className="mt-10 grid gap-6 md:grid-cols-3">
              {services.map((x) => (
                <li key={x.name} className="border-t-4 border-gold bg-navy p-7">
                  <Check className="h-7 w-7 text-gold" aria-hidden="true" />
                  <p className="athletic mt-3 text-[26px] text-white rtl:text-[22px]">{x.name}</p>
                  {x.body && <p className="mt-2 text-mist">{x.body}</p>}
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {steps.length > 0 && (
        <section className="mx-auto max-w-[1280px] px-6 py-20" data-branch-steps>
          <SectionHead eyebrow={t("stepsEyebrow")} title={t("stepsTitle")} />
          <ol className="mt-10 grid gap-6 md:grid-cols-4">
            {steps.map((x, i) => (
              <li key={x} className="border border-white/10 bg-navy-deep p-6">
                <span className="athletic text-[44px] text-gold">{i + 1}</span>
                <p className="mt-2 text-[18px] text-white">{x}</p>
              </li>
            ))}
          </ol>
        </section>
      )}

      {hasStory && (
        <section id="story" className="scroll-mt-24 bg-gold text-navy" data-branch-story>
          <div className="mx-auto grid max-w-[1280px] items-center gap-10 px-6 py-16 md:grid-cols-[1fr_1.1fr]">
            {d.storyImage && (
              <div className="relative aspect-[4/3] overflow-hidden rounded-[4px] bg-navy">
                <Image src={d.storyImage} alt={d.storyImageAlt[lang]} fill sizes="(min-width: 768px) 45vw, 100vw" className="object-contain" unoptimized={!d.storyImage.startsWith("/") || d.storyImage.startsWith("/api/")} />
              </div>
            )}
            <div>
              <p className="text-[13px] font-bold uppercase tracking-[0.08em] rtl:tracking-normal">{t("storyEyebrow")}</p>
              <h2 className="athletic mt-3 text-[40px] md:text-[52px] rtl:text-[32px] rtl:md:text-[40px]">{d.storyTitle[lang]}</h2>
              {d.story[lang] && <p className="mt-4 whitespace-pre-line text-[19px] leading-relaxed">{d.story[lang]}</p>}
              {d.quote[lang] && (
                <blockquote className="mt-6 border-s-4 border-navy ps-5" data-branch-quote>
                  <Quote className="h-6 w-6" aria-hidden="true" />
                  <p className="mt-2 text-[19px] italic">{d.quote[lang]}</p>
                  {d.quoteBy && <footer className="mt-2 text-[14px] font-semibold">{d.quoteBy}</footer>}
                </blockquote>
              )}
              {d.storyLink && (
                <a href={d.storyLink} target="_blank" rel="noopener noreferrer" className="mt-6 inline-flex min-h-[44px] items-center gap-2 font-bold underline-offset-4 hover:underline">
                  <ExternalLink className="h-4 w-4" aria-hidden="true" /> {t("storyLink")}
                </a>
              )}
            </div>
          </div>
        </section>
      )}

      <SocialProof testimonials={social.testimonials} partners={social.partners} lang={lang} />

      {branch.proof.length > 1 && <ProofList title={t("proofTitle")} items={branch.proof} />}

      <section id="request" className="mx-auto max-w-[1280px] scroll-mt-24 px-6 py-20" data-branch-request-section>
        <SectionHead eyebrow={t("requestEyebrow")} title={d.cta[lang] || t("inquire")} />
        <p className="mb-8 mt-4 max-w-[640px] text-mist">{t(`requestIntro.${d.form || "general"}`)}</p>
        <BranchRequestForm branch={branch.slug} kind={d.form || "general"} />
      </section>

      <section className="mx-auto max-w-[1280px] px-6 pb-[60px] pt-8">
        <p className="mb-6 text-ash">{t("others")}</p>
        <ul className="flex flex-wrap gap-x-10 gap-y-4">
          {others.map((b) => (
            <li key={b.slug}>
              <Link href={`/branches/${b.slug}`} className="text-[26px] text-white/60 transition-colors hover:text-white">
                {b.title[lang]}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
