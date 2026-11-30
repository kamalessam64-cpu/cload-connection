import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * Full-bleed photo header: a navy wash over the photo, a gold chevron label, a bold condensed italic
 * headline and optional actions or stats below it. Text animates in with CSS so it is never hidden while scripts load.
 */
export function PageHero({
  photo,
  alt,
  eyebrow,
  title,
  body,
  children,
  size = "md",
  credit,
  creditUrl,
}: {
  photo: string;
  alt: string;
  eyebrow?: string;
  title: string;
  body?: string;
  children?: React.ReactNode;
  size?: "lg" | "md";
  credit?: string;
  creditUrl?: string;
}) {
  return (
    <section data-page-hero className={cn("photo-wash relative isolate -mt-[1px] flex overflow-hidden bg-navy", size === "lg" ? "min-h-[calc(100svh-96px)] items-center" : "min-h-[440px] items-end md:min-h-[520px]")}>
      <Image src={photo} alt={alt} fill priority sizes="100vw" className="ken-burns -z-10 object-cover" unoptimized={photo.startsWith("/api/")} />
      <div className={cn("relative z-10 mx-auto w-full max-w-[1280px] px-6", size === "lg" ? "py-14" : "pb-16 pt-28")}>
        {eyebrow && <p className="eyebrow chev animate-[fadeIn_0.6s_ease-out]">{eyebrow}</p>}
        <h1
          className={cn(
            "athletic mt-5 max-w-[980px] text-white [text-shadow:0_4px_30px_rgba(0,0,0,0.35)] animate-[fadeIn_0.7s_cubic-bezier(0.22,1,0.36,1)]",
            size === "lg" ? "text-[60px] sm:text-[80px] md:text-[100px] rtl:text-[44px] rtl:sm:text-[58px] rtl:md:text-[74px]" : "text-[52px] md:text-[88px] rtl:text-[40px] rtl:md:text-[64px]",
          )}
        >
          {title}
        </h1>
        {body && <p className="mt-6 max-w-[620px] text-[19px] leading-relaxed text-white/90 animate-[fadeIn_0.9s_ease-out] md:text-[21px]">{body}</p>}
        {children && <div className={cn("animate-[fadeIn_1.1s_ease-out]", size === "lg" ? "mt-8" : "mt-9")}>{children}</div>}
      </div>
      {credit && (
        <p className="absolute bottom-3 end-4 z-10 max-w-[60%] text-end text-[12px] text-white/80" data-photo-credit>
          {creditUrl ? (
            <a href={creditUrl} target="_blank" rel="noopener noreferrer" className="hover:text-white hover:underline">
              {credit}
            </a>
          ) : (
            credit
          )}
        </p>
      )}
    </section>
  );
}

/** Section heading in the athletic style: gold chevron label above a condensed italic title. */
export function SectionHead({ eyebrow, title, action, className }: { eyebrow?: string; title: string; action?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-6", className)}>
      <div>
        {eyebrow && <p className="eyebrow chev">{eyebrow}</p>}
        <h2 className="athletic mt-3 text-[44px] text-white md:text-[64px] rtl:text-[34px] rtl:md:text-[46px]">{title}</h2>
      </div>
      {action}
    </div>
  );
}
