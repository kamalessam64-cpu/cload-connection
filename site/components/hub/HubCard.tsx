import Image from "next/image";
import { Download, FileText, GraduationCap, PlayCircle } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export type HubCardItem = {
  id: string;
  kind: "article" | "video" | "download";
  topic: string;
  topicLabel: string;
  kindLabel: string;
  title: string;
  summary: string;
  image: string;
  date: string;
  author: string;
  /** Shown when the article ends with an exam and a certificate. */
  examLabel?: string;
  imageAlt?: string;
};

const ICON = { article: FileText, video: PlayCircle, download: Download };

/** One knowledge hub item: photo, type, topic, title, date, and a badge when it ends with an exam. */
export function HubCard({ item, large = false }: { item: HubCardItem; large?: boolean }) {
  const Icon = ICON[item.kind];
  return (
    <Link
      href={`/hub/${item.id}`}
      data-hub-item={item.id}
      data-kind={item.kind}
      data-has-exam={item.examLabel ? true : undefined}
      className={cn("group flex h-full flex-col overflow-hidden border border-white/10 bg-navy-deep transition-[border-color,transform] duration-300 hover:-translate-y-1 hover:border-gold", large && "md:flex-row")}
    >
      <div className={cn("relative aspect-[16/10] overflow-hidden bg-navy", large && "md:aspect-auto md:min-h-[360px] md:w-[58%]")}>
        {item.image ? (
          <Image src={item.image} alt={item.imageAlt ?? ""} fill sizes={large ? "(min-width: 768px) 700px, 100vw" : "(min-width: 1024px) 400px, 100vw"} className="object-cover transition-transform duration-700 group-hover:scale-105" unoptimized={item.image.startsWith("/api/")} />
        ) : (
          <div className="grid h-full place-items-center bg-gradient-to-br from-navy-deep to-[#10265e]">
            <Icon className="h-14 w-14 text-gold/60" aria-hidden="true" />
          </div>
        )}
        <span className="absolute start-0 top-4 inline-flex items-center gap-1.5 bg-gold px-3 py-1.5 text-[12px] font-bold uppercase tracking-[0.08em] text-navy rtl:tracking-normal">
          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
          {item.kindLabel}
        </span>
        {item.examLabel && (
          <span data-exam-badge className="absolute end-3 top-4 inline-flex items-center gap-1.5 bg-navy/90 px-3 py-1.5 text-[12px] font-bold uppercase text-gold ring-1 ring-gold/60">
            <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
            {item.examLabel}
          </span>
        )}
      </div>
      <div className={cn("flex flex-1 flex-col p-6", large && "md:justify-center md:p-10")}>
        <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-sky rtl:tracking-normal">{item.topicLabel}</p>
        <h3 className={cn("athletic mt-3 text-white transition-colors group-hover:text-gold", large ? "text-[40px] md:text-[52px] rtl:text-[30px] rtl:md:text-[38px]" : "text-[28px] rtl:text-[22px]")}>{item.title}</h3>
        <p className="mt-3 line-clamp-3 text-[15px] leading-relaxed text-mist">{item.summary}</p>
        <p className="mt-auto pt-5 text-[13px] text-ash">
          {item.author ? `${item.author} · ` : ""}
          {item.date}
        </p>
      </div>
    </Link>
  );
}
