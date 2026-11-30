/** Dates are stored as YYYY-MM-DD or YYYY-MM and shown in the visitor's language, in UTC so the day never shifts. */
export function formatDay(date: string, locale: string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" }): string {
  const d = new Date(`${date.length === 7 ? `${date}-01` : date}T00:00:00Z`);
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-GB", { ...opts, timeZone: "UTC" }).format(d);
}

/** Today's date (YYYY-MM-DD) on Peak's clock (Cairo), so a late dinner is logged on the right day. */
export function todayIn(timeZone = "Africa/Cairo"): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

/** The hour (0-23) on Peak's clock (Cairo). */
export function hourIn(timeZone = "Africa/Cairo"): number {
  return Number(new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", hourCycle: "h23" }).format(new Date()));
}

/** The Cairo calendar day of a stored UTC time ("2026-10-23 22:30:00" is already the 24th in Cairo). */
export function dayIn(sqlUtc: string, timeZone = "Africa/Cairo"): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(sqlUtc.replace(" ", "T") + "Z"));
}
