import Image from "next/image";
import { CalendarDays, MapPin, Users } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export type EventCardItem = {
  id: string;
  title: string;
  summary: string;
  day: string;
  month: string;
  year: string;
  when: string;
  mode: string;
  venue: string;
  price: string;
  free: boolean;
  seatsLine?: string;
  full: boolean;
  image: string;
  past: boolean;
  registered: boolean;
  registeredLabel: string;
  cta: string;
};

/** Square gold date block: day (or a dash when the day is not fixed yet), month and year. */
export function DateBlock({ day, month, year, past }: { day: string; month: string; year: string; past?: boolean }) {
  return (
    <div className={cn("flex w-[88px] shrink-0 flex-col items-center justify-center py-3 text-center", past ? "bg-white/10 text-mist" : "bg-gold text-navy")} data-date-block>
      <span className="athletic text-[44px] not-italic leading-none">{day}</span>
      <span className="mt-1 text-[13px] font-bold uppercase tracking-[0.08em] rtl:tracking-normal">{month}</span>
      <span className="text-[12px] font-semibold opacity-75">{year}</span>
    </div>
  );
}

export function EventCard({ e }: { e: EventCardItem }) {
  return (
    <Link
      href={`/events/${e.id}`}
      data-event={e.id}
      data-past={e.past || undefined}
      className={cn("group grid overflow-hidden border border-white/10 bg-navy-deep transition-[border-color,transform] duration-300 hover:-translate-y-0.5 hover:border-gold md:grid-cols-[auto_1fr_260px]", e.past && "opacity-80")}
    >
      <div className="flex md:block">
        <DateBlock day={e.day} month={e.month} year={e.year} past={e.past} />
      </div>
      <div className="flex flex-col p-6">
        <div className="flex flex-wrap items-center gap-2 text-[12px] font-bold uppercase tracking-[0.08em] rtl:tracking-normal">
          <span className="text-sky">{e.mode}</span>
          {e.free && <span className="bg-emerald-500 px-2 py-0.5 text-navy">{e.price}</span>}
          {e.registered && <span className="bg-sky px-2 py-0.5 text-navy" data-registered>{e.registeredLabel}</span>}
        </div>
        <h3 className="athletic mt-3 text-[30px] text-white transition-colors group-hover:text-gold rtl:text-[24px]">{e.title}</h3>
        <p className="mt-2 line-clamp-2 text-[15px] text-mist">{e.summary}</p>
        <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-[14px] text-ash">
          {e.when && (
            <span className="inline-flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-gold" aria-hidden="true" />
              {e.when}
            </span>
          )}
          {e.venue && (
            <span className="inline-flex items-center gap-2">
              <MapPin className="h-4 w-4 text-gold" aria-hidden="true" />
              {e.venue}
            </span>
          )}
          {e.seatsLine && (
            <span className={cn("inline-flex items-center gap-2", e.full && "text-red-300")}>
              <Users className="h-4 w-4 text-gold" aria-hidden="true" />
              {e.seatsLine}
            </span>
          )}
          {!e.free && e.price && <span className="font-semibold text-gold">{e.price}</span>}
        </div>
      </div>
      <div className="relative hidden min-h-[180px] md:block">
        {e.image && <Image src={e.image} alt="" fill sizes="260px" className="object-cover transition-transform duration-700 group-hover:scale-105" unoptimized={e.image.startsWith("/api/")} />}
        <div className="absolute inset-0 bg-gradient-to-r from-navy-deep to-transparent rtl:bg-gradient-to-l" />
        <span className="btn-solid absolute bottom-4 end-4 !min-h-[38px] !px-4 !text-[14px]">{e.cta}</span>
      </div>
    </Link>
  );
}
