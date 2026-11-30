import { getLocale, getTranslations } from "next-intl/server";
import { getCourse } from "@/content/courses";

export async function MethodSeries() {
  const t = await getTranslations("method");
  const c = await getTranslations("courses");
  const locale = await getLocale();
  const lang = locale === "ar" ? "ar" : "en";
  const series = getCourse("performance-training-series");
  if (!series) return null;

  return (
    <section className="mx-auto max-w-[1280px] px-6 py-[96px] md:py-[120px]">
      <h2 className="max-w-[760px] text-[38px] leading-[1.1] tracking-[-1.4px] md:text-heading">{series.title[lang]}</h2>
      <p className="mt-6 max-w-[560px] text-body text-mist">{t("intro")}</p>

      <div className="mt-14 grid gap-12 md:grid-cols-3 md:gap-0">
        {series.modules.map((m, i) => (
          <div key={m.title.en} data-module className={`md:px-8 ${i > 0 ? "md:border-s md:border-gold/40" : "md:ps-0"}`}>
            <div className="mb-6 h-[3px] w-12 bg-gold" />
            <h3 className="text-[26px] leading-tight text-white">{m.title[lang]}</h3>
            <ul className="mt-6 space-y-4 text-mist">
              {m.items[lang].map((x) => (
                <li key={x} className="flex gap-3">
                  <span aria-hidden="true" className="mt-[0.7em] h-[6px] w-[6px] shrink-0 rounded-full bg-sky" />
                  <span>{x}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {series.next ? (
        <p className="mt-14 text-gold">
          {c("nextCohort")}: {series.next[lang]}
        </p>
      ) : null}
    </section>
  );
}
