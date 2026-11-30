import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowLeft, Check } from "lucide-react";
import { ApplicationForm } from "@/components/careers/ApplicationForm";
import { Link } from "@/i18n/navigation";
import { getBranches, getOpenJob } from "@/lib/content";
import { applyCopy } from "@/lib/careersCopy";
import { formatDay } from "@/lib/dates";
import { pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ locale: string; id: string }> };

export async function generateMetadata({ params }: Params) {
  const { locale, id } = await params;
  const job = id === "apply" ? undefined : await getOpenJob(id);
  const t = await getTranslations({ locale, namespace: "careers" });
  const lang = locale === "ar" ? "ar" : "en";
  if (id === "apply") return pageMetadata(locale, "/careers/apply", `${t("generalTitle")} | Peak Performers`, t("generalBody"));
  if (!job) return {};
  return pageMetadata(locale, `/careers/${id}`, `${job.title[lang]} | Peak Performers`, job.summary[lang]);
}

/** One role and its application form. "/careers/apply" is the general application with no specific role. */
export default async function JobPage({ params }: Params) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const lang = locale === "ar" ? "ar" : "en";
  const t = await getTranslations("careers");
  const general = id === "apply";
  const job = general ? undefined : await getOpenJob(id);
  if (!general && !job) notFound();
  const branch = job ? (await getBranches()).find((b) => b.slug === job.branch) : undefined;
  const list = (items: string[]) => (
    <ul className="mt-4 grid gap-2">
      {items.map((x) => (
        <li key={x} className="flex items-start gap-3 text-[17px] text-white/90">
          <Check className="mt-1 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
          {x}
        </li>
      ))}
    </ul>
  );

  return (
    <main className="mx-auto max-w-[1180px] px-6 py-14 md:py-20">
      <Link href="/careers" className="inline-flex items-center gap-2 text-[15px] font-semibold text-mist hover:text-white">
        <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
        {t("back")}
      </Link>
      <div className="mt-8">
        <p className="eyebrow chev">{job ? [t(`types.${job.type}`), job.location[lang], branch?.title[lang]].filter(Boolean).join(" · ") : t("generalEyebrow")}</p>
      </div>
      <h1 className="athletic mt-4 text-[44px] text-white md:text-[68px] rtl:text-[34px] rtl:md:text-[50px]">{job ? job.title[lang] : t("generalTitle")}</h1>
      <p className="mt-5 max-w-[760px] text-[19px] leading-relaxed text-mist">{job ? job.summary[lang] : t("generalBody")}</p>
      {job?.closes && <p className="mt-3 text-[14px] text-ash">{t("closes", { date: formatDay(job.closes, locale) })}</p>}

      <div className="mt-12 grid gap-12 lg:grid-cols-[1fr_1.1fr]">
        {job && (job.duties[lang].length > 0 || job.requirements[lang].length > 0) ? (
          <div className="grid h-fit gap-10">
            {job.duties[lang].length > 0 && (
              <section>
                <h2 className="athletic text-[30px] text-white rtl:text-[24px]">{t("duties")}</h2>
                {list(job.duties[lang])}
              </section>
            )}
            {job.requirements[lang].length > 0 && (
              <section>
                <h2 className="athletic text-[30px] text-white rtl:text-[24px]">{t("requirements")}</h2>
                {list(job.requirements[lang])}
              </section>
            )}
          </div>
        ) : (
          <div className="h-fit border-s-4 border-gold bg-navy-deep p-6 text-[17px] text-mist">{t("generalNote")}</div>
        )}
        <section className="border-t-4 border-gold bg-navy-deep p-6 md:p-8">
          <h2 className="athletic text-[32px] text-white rtl:text-[26px]">{t("applyTitle")}</h2>
          <p className="mb-6 mt-2 text-[15px] text-ash">{t("applyNote")}</p>
          <ApplicationForm jobId={job?.id ?? ""} locale={locale} copy={applyCopy(t as never)} />
        </section>
      </div>
    </main>
  );
}
