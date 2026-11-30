import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import type { WorkItem } from "@/lib/content";

export type ProofRow = Omit<WorkItem, "branch" | "id"> & { id?: string; branch?: string };

export async function ProofList({ items, title }: { items: ProofRow[]; title: string }) {
  if (items.length === 0) return null;
  const locale = await getLocale();
  const t = await getTranslations("proof");
  const lang = locale === "ar" ? "ar" : "en";
  const fmt = new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-GB", { month: "long", year: "numeric", timeZone: "UTC" });

  return (
    <section className="mx-auto max-w-[1280px] px-6 py-[60px] md:py-[96px]">
      <h2 className="mb-10 text-[34px] leading-[1.1] tracking-[-1.2px] md:text-[48px]">{title}</h2>
      <ul>
        {[...items]
          .sort((a, b) => b.date.localeCompare(a.date))
          .map((p) => (
            <li
              key={p.source}
              data-proof
              className="grid items-start gap-4 border-t border-white/10 py-7 last:border-b md:grid-cols-[150px_200px_1fr_auto] md:gap-8"
            >
              {p.image ? (
                <div className="relative aspect-[4/5] w-[120px] overflow-hidden rounded-[16px] border-2 border-gold md:w-full">
                  <Image unoptimized={p.image.startsWith("/api/")} src={p.image} alt={p.imageAlt?.[lang] ?? ""} width={400} height={500} className="h-full w-full object-cover" />
                  <div aria-hidden="true" className="absolute inset-0 bg-navy/20" />
                </div>
              ) : (
                <div className="hidden md:block" />
              )}
              <span className="text-gold md:pt-1">{fmt.format(new Date(`${p.date}-01T00:00:00Z`))}</span>
              <span className="text-[20px] leading-snug text-white md:pt-1 md:text-[22px]">
                {p.branch ? <span className="me-3 text-ash">{p.branch}</span> : null}
                {p.text[lang]}
              </span>
              <a href={p.source} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center self-start text-[14px] text-sky underline-offset-4 hover:underline md:min-h-0 md:pt-2">
                {t("view")}
              </a>
            </li>
          ))}
      </ul>
    </section>
  );
}
