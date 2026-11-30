import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Quote } from "lucide-react";
import { SectionHead } from "@/components/PageHero";
import type { PartnerView, TestimonialView } from "@/lib/content";

/**
 * Testimonials and partner logos. Each part renders only when the admin has published entries with
 * permission, so the page never shows an empty or made-up section.
 */
export async function SocialProof({ testimonials, partners, lang }: { testimonials: TestimonialView[]; partners: PartnerView[]; lang: "ar" | "en" }) {
  if (!testimonials.length && !partners.length) return null;
  const t = await getTranslations("social");
  return (
    <section className="mx-auto max-w-[1280px] px-6 py-20" data-social-proof>
      {testimonials.length > 0 && (
        <>
          <SectionHead eyebrow={t("eyebrow")} title={t("title")} />
          <ul className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3" data-testimonials>
            {testimonials.slice(0, 6).map((x) => (
              <li key={x.id} className="flex flex-col border-t-4 border-gold bg-navy-deep p-7" data-testimonial>
                <Quote className="h-7 w-7 text-gold" aria-hidden="true" />
                <blockquote className="mt-3 flex-1 whitespace-pre-line text-[18px] leading-relaxed text-white" dir="auto">
                  {x.quote[lang]}
                </blockquote>
                <div className="mt-6 flex items-center gap-3">
                  {x.photo && (
                    <Image src={x.photo} alt="" width={48} height={48} className="h-12 w-12 rounded-full object-cover" unoptimized={!x.photo.startsWith("/") || x.photo.startsWith("/api/")} />
                  )}
                  <span>
                    <span className="block font-semibold text-white">{x.name}</span>
                    <span className="text-[14px] text-ash">{[x.role[lang], x.organization].filter(Boolean).join(" · ")}</span>
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
      {partners.length > 0 && (
        <div className={testimonials.length ? "mt-16" : ""} data-partners>
          <p className="eyebrow chev">{t("partners")}</p>
          <ul className="mt-6 flex flex-wrap items-center gap-x-10 gap-y-6">
            {partners.map((p) => {
              const logo = <Image src={p.logo} alt={p.name} width={160} height={64} className="h-12 w-auto max-w-[160px] object-contain opacity-80 transition-opacity hover:opacity-100" unoptimized={!p.logo.startsWith("/") || p.logo.startsWith("/api/")} />;
              return (
                <li key={p.id} data-partner={p.name}>
                  {p.url ? (
                    <a href={p.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center">
                      {logo}
                    </a>
                  ) : (
                    logo
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
