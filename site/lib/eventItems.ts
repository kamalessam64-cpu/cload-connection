import type { EventCardItem } from "@/components/events/EventCard";
import type { EventView } from "./content";
import { isPastEvent } from "./content";

type T = (key: string, values?: Record<string, string | number>) => string;

const fmt = (locale: string, opts: Intl.DateTimeFormatOptions, date: Date) =>
  new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-GB", { ...opts, timeZone: "UTC" }).format(date);

export function eventDate(e: EventView): Date {
  return new Date(`${e.month}-${String(e.day ?? 1).padStart(2, "0")}T00:00:00Z`);
}

export function eventPrice(e: EventView, t: T, locale: string): { label: string; free: boolean } {
  if (e.priceEgp === undefined) return { label: "", free: false };
  if (e.priceEgp === 0) return { label: t("free"), free: true };
  return { label: `${new Intl.NumberFormat(locale === "ar" ? "ar-EG" : "en-US").format(e.priceEgp)} ${t("egp")}`, free: false };
}

export function eventCardItem(e: EventView, t: T, locale: string, taken: number, mine: boolean, today?: string): EventCardItem {
  const lang = locale === "ar" ? "ar" : "en";
  const d = eventDate(e);
  const past = isPastEvent(e, today);
  const left = e.seats !== undefined ? Math.max(0, e.seats - taken) : undefined;
  const dayText = e.day !== undefined ? fmt(locale, { day: "numeric", month: "long", year: "numeric" }, d) : fmt(locale, { month: "long", year: "numeric" }, d);
  const price = eventPrice(e, t, locale);
  return {
    id: e.id,
    title: e.title[lang],
    summary: e.summary[lang],
    day: e.day !== undefined ? fmt(locale, { day: "numeric" }, d) : "–",
    month: fmt(locale, { month: "short" }, d),
    year: fmt(locale, { year: "numeric" }, d),
    when: [dayText, e.time[lang]].filter(Boolean).join(" · "),
    mode: t(`modes.${e.mode}`),
    venue: e.venue[lang],
    price: price.label,
    free: price.free,
    seatsLine: past || left === undefined ? undefined : left === 0 ? t("full") : t("seatsLeft", { n: left }),
    full: left === 0,
    image: e.image,
    past,
    registered: mine,
    registeredLabel: t("youAreIn"),
    cta: past ? t("recap") : t("details"),
  };
}
