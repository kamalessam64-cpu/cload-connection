import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export type BranchCard = { slug: string; title: string; summary: string; status: string; soon: boolean; photo: string; photoAlt: string; cta: string };

/** Where each branch card leads: online coaching has its own page, the rest have a branch page. */
export const branchHref = (slug: string) => (slug === "coaching" ? "/coaching" : `/branches/${slug}`);

/**
 * The branches as large photo cards: a real picture of the work, the number, the name, one sentence
 * and where it leads. The first card spans the full width on large screens.
 */
export function BranchGrid({ items }: { items: BranchCard[] }) {
  return (
    <ul className="mx-auto grid max-w-[1280px] gap-5 px-6 md:grid-cols-2" data-branch-grid>
      {items.map((b, i) => (
        <li key={b.slug} data-branch={b.slug} className={cn(i === 0 && items.length % 2 === 1 && "md:col-span-2")}>
          <Link href={branchHref(b.slug)} className="group relative flex min-h-[380px] flex-col justify-end overflow-hidden bg-navy-deep md:min-h-[440px]">
            {b.photo ? (
              <Image
                src={b.photo}
                alt={b.photoAlt}
                fill
                sizes="(min-width: 768px) 640px, 100vw"
                className="object-cover object-[50%_35%] transition-transform duration-700 ease-out group-hover:scale-105"
                unoptimized={b.photo.startsWith("/api/")}
              />
            ) : null}
            <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-navy via-navy/75 to-navy/10" />
            <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-gold transition-transform duration-500 group-hover:scale-x-100 rtl:origin-right" />
            <span className="athletic absolute start-6 top-5 text-[44px] leading-none text-gold/90 md:start-8 md:top-7" aria-hidden="true">
              {String(i + 1).padStart(2, "0")}
            </span>
            {b.soon && <span className="absolute end-6 top-6 bg-white/10 px-3 py-1 text-[12px] font-semibold uppercase tracking-wide text-white backdrop-blur md:end-8 md:top-8">{b.status}</span>}
            <span className="relative block p-6 md:p-8">
              <span className="athletic block text-[34px] leading-[1.02] text-white md:text-[44px] rtl:text-[28px] rtl:md:text-[36px]">{b.title}</span>
              <span className="mt-3 block max-w-[520px] text-[17px] leading-relaxed text-white/85">{b.summary}</span>
              <span className="mt-5 inline-flex min-h-[44px] items-center gap-2 font-semibold text-gold">
                {b.cta}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" aria-hidden="true" />
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
