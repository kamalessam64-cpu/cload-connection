import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowRight, Briefcase, MapPin } from "lucide-react";
import { PageHero, SectionHead } from "@/components/PageHero";
import { Link } from "@/i18n/navigation";
import { getBranches, getOpenJobs, getPagePhoto } from "@/lib/content";
import { formatDay } from "@/lib/dates";
import { pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "careers" });
  return pageMetadata(locale, "/careers", `${t("title")} | Peak Performers`, t("intro"));
}

export default async function CareersPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const lang = locale === "ar" ? "ar" : "en";
  const t = await getTranslations("careers");
  const [jobs, branches, photo] = await Promise.all([getOpenJobs(), getBranches(), getPagePhoto("careers")]);

  return (
    <main>
      <PageHero photo={photo.image} alt={photo.alt[lang]} credit={photo.credit} creditUrl={photo.creditUrl} eyebrow={t("eyebrow")} title={t("title")} body={t("intro")}>
        <a href="#roles" className="btn-solid">
          {t("seeRoles")}
        </a>
      </PageHero>

      <section className="mx-auto max-w-[1280px] px-6 py-16 md:py-20" id="roles" data-open-roles={jobs.length}>
        <SectionHead eyebrow={t("rolesEyebrow")} title={t("rolesTitle")} />
        {jobs.length === 0 ? (
          <p className="mt-8 max-w-[640px] text-[18px] text-mist" data-no-roles>
            {t("noRoles")}
          </p>
        ) : (
          <ul className="mt-10 grid gap-4">
            {jobs.map((j) => (
              <li key={j.id}>
                <Link href={`/careers/${j.id}`} data-job={j.id} className="group grid gap-3 border border-white/10 bg-navy-deep p-6 transition-colors hover:border-gold md:grid-cols-[1fr_auto] md:items-center">
                  <div>
                    <p className="flex flex-wrap gap-x-5 gap-y-1 text-[13px] font-semibold uppercase tracking-[0.08em] text-sky rtl:tracking-normal">
                      <span className="inline-flex items-center gap-1.5">
                        <Briefcase className="h-4 w-4" aria-hidden="true" />
                        {t(`types.${j.type}`)}
                      </span>
                      {j.location[lang] && (
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="h-4 w-4" aria-hidden="true" />
                          {j.location[lang]}
                        </span>
                      )}
                      {branches.find((b) => b.slug === j.branch) && <span>{branches.find((b) => b.slug === j.branch)!.title[lang]}</span>}
                    </p>
                    <h3 className="athletic mt-2 text-[32px] text-white group-hover:text-gold rtl:text-[24px]">{j.title[lang]}</h3>
                    <p className="mt-2 text-mist">{j.summary[lang]}</p>
                    {j.closes && <p className="mt-2 text-[13px] text-ash">{t("closes", { date: formatDay(j.closes, locale) })}</p>}
                  </div>
                  <span className="btn-line !min-h-[42px] !text-[14px]">
                    {t("apply")}
                    <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="slash-top bg-navy-deep">
        <div className="mx-auto grid max-w-[1280px] items-center gap-8 px-6 pb-20 pt-24 md:grid-cols-[1fr_auto]">
          <div>
            <p className="eyebrow chev">{t("generalEyebrow")}</p>
            <h2 className="athletic mt-3 text-[44px] text-white md:text-[60px] rtl:text-[34px] rtl:md:text-[44px]">{t("generalTitle")}</h2>
            <p className="mt-4 max-w-[620px] text-[18px] text-mist">{t("generalBody")}</p>
          </div>
          <Link href="/careers/apply" className="btn-solid" data-general-apply>
            {t("generalCta")}
          </Link>
        </div>
      </section>
    </main>
  );
}
