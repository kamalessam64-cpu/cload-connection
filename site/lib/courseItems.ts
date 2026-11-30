import type { CourseCardItem } from "@/components/CourseCard";
import type { Course } from "@/content/courses";
import type { PriceView } from "@/components/PriceTag";
import { coursePricing, type PriceInput } from "@/lib/pricing";

type T = (key: string) => string;

export function monthYear(date: string, locale: string): string {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${date}-01T00:00:00Z`),
  );
}

export function priceView(c: PriceInput, t: T, locale: string, today?: string): PriceView {
  const p = coursePricing(c, today);
  const egp = (v: number) => `${new Intl.NumberFormat(locale === "ar" ? "ar-EG" : "en-US").format(v)} ${t("egp")}`;
  if (p.kind === "free") return { kind: "free", label: t("freeLabel") };
  if (p.kind === "none") return { kind: "none", label: "" };
  if (p.kind === "full") return { kind: "full", label: egp(p.price) };
  const until = p.endsOn
    ? `${t("until")}: ${new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-GB", { day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${p.endsOn}T00:00:00Z`))}`
    : undefined;
  return { kind: "discount", label: egp(p.price), was: egp(p.was), wasLabel: t("was"), percent: p.percent, offLabel: t("off"), until };
}

export function statusLine(c: Course, t: T, locale: string): string {
  const lang = locale === "ar" ? "ar" : "en";
  if (c.status === "enrolling" && c.next) return `${t("statusEnrolling")}. ${t("nextCohort")}: ${c.next[lang]}`;
  if (c.lastHeld) return `${t("statusWaitlist")}. ${t("lastHeld")}: ${monthYear(c.lastHeld, locale)}`;
  return t("statusWaitlist");
}

export function toCardItem(c: Course, t: T, locale: string, index: number): CourseCardItem {
  const lang = locale === "ar" ? "ar" : "en";
  const badges = [...c.format.map((f) => t(`format.${f}`)), ...(c.certificate ? [t("certificate")] : [])];
  return {
    slug: c.slug,
    title: c.title[lang],
    summary: c.summary[lang],
    badges,
    price: priceView(c, t, locale),
    statusLine: statusLine(c, t, locale),
    art: index % 3,
    free: c.free,
    kind: c.kind,
    coverUrl: c.coverUrl,
    searchText: [c.title.en, c.title.ar, c.summary.en, c.summary.ar, c.audience.en, c.audience.ar, ...badges].join(" ").toLowerCase(),
  };
}

export function cardItems(list: Course[], t: T, locale: string): CourseCardItem[] {
  return list.map((c, i) => toCardItem(c, t, locale, i));
}
