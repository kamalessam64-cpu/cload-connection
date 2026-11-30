import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import { getTeam } from "@/lib/content";

export async function CoachesSection() {
  const locale = await getLocale();
  const t = await getTranslations("team");
  const team = await getTeam();
  if (team.length === 0) return null;
  const lang = locale === "ar" ? "ar" : "en";

  return (
    <section className="mx-auto max-w-[1280px] px-6 py-[60px] md:py-[100px]">
      <h2 className="max-w-[760px] text-[38px] leading-[1.1] tracking-[-1.4px] md:text-heading">{t("title")}</h2>

      <div className="mt-14 grid gap-16">
        {team.map((c) => (
          <article key={c.id} data-coach={c.id} className="grid gap-8 md:grid-cols-[320px_1fr] md:gap-14">
            <div className="relative aspect-[3/4] w-[220px] overflow-hidden rounded-[24px] border-2 border-gold md:w-full">
              {c.photo ? (
                <Image src={c.photo} alt={c.name[lang]} width={560} height={760} unoptimized={c.photo.startsWith("/api/")} className="h-full w-full object-cover object-top" />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-navy-deep text-[56px] text-gold" aria-hidden="true">
                  {c.name.en.split(" ").map((w) => w[0]).slice(0, 2).join("")}
                </div>
              )}
              <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-navy/50 to-transparent" />
            </div>
            <div>
              <h3 className="text-[34px] leading-tight md:text-[44px]">{c.name[lang]}</h3>
              <p className="mt-2 text-gold">{c.role[lang]}</p>
              <p className="mt-6 max-w-[620px] text-[20px] leading-relaxed text-white">{c.bio[lang]}</p>
              <ul className="mt-8 grid max-w-[720px] gap-x-10 gap-y-3 text-[16px] text-mist md:grid-cols-2">
                {c.credentials[lang].map((x) => (
                  <li key={x} className="flex gap-3">
                    <span aria-hidden="true" className="mt-[0.65em] h-[5px] w-[5px] shrink-0 rounded-full bg-sky" />
                    <span>{x}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-6 text-[14px] text-ash">{t("note")}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
