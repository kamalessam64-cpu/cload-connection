import { one, run } from "./shared";

export async function recordView(v: { day: string; path: string; referrer: string; visitor: string; device: string; locale: string }) {
  await run("INSERT INTO page_views (day, path, referrer, visitor, device, locale) VALUES (?, ?, ?, ?, ?, ?)", [v.day, v.path, v.referrer, v.visitor, v.device, v.locale]);
  // keep about a year of statistics; older rows are removed now and then
  if (Math.random() < 0.01) await run("DELETE FROM page_views WHERE day < date('now', '-400 days')");
}

export type Stats = {
  views: number;
  visitors: number;
  daily: { day: string; views: number; visitors: number }[];
  pages: { path: string; views: number }[];
  referrers: { host: string; views: number }[];
  devices: { device: string; views: number }[];
  locales: { locale: string; views: number }[];
  signups: number;
  applications: number;
  inquiries: number;
  registrations: number;
};

/** Totals since a day (YYYY-MM-DD). Visitors are counted per day, so a returning visitor counts once per day. */
export async function siteStats(since: string): Promise<Stats> {
  const n = async (sql: string) => Number((await one(sql, [since]))?.n ?? 0);
  const rows = async (sql: string) => (await run(sql, [since])).rows;
  const [views, visitors, daily, pages, referrers, devices, locales, signups, applications, inquiries, registrations] = await Promise.all([
    n("SELECT COUNT(*) AS n FROM page_views WHERE day >= ?"),
    n("SELECT COUNT(*) AS n FROM (SELECT DISTINCT day, visitor FROM page_views WHERE day >= ?)"),
    rows("SELECT day, COUNT(*) AS v, COUNT(DISTINCT visitor) AS u FROM page_views WHERE day >= ? GROUP BY day ORDER BY day"),
    rows("SELECT path, COUNT(*) AS v FROM page_views WHERE day >= ? GROUP BY path ORDER BY v DESC LIMIT 15"),
    rows("SELECT referrer, COUNT(*) AS v FROM page_views WHERE day >= ? AND referrer != '' GROUP BY referrer ORDER BY v DESC LIMIT 10"),
    rows("SELECT device, COUNT(*) AS v FROM page_views WHERE day >= ? GROUP BY device ORDER BY v DESC"),
    rows("SELECT locale, COUNT(*) AS v FROM page_views WHERE day >= ? GROUP BY locale ORDER BY v DESC"),
    n("SELECT COUNT(*) AS n FROM users WHERE role = 'student' AND date(created_at) >= ?"),
    n("SELECT COUNT(*) AS n FROM job_applications WHERE date(created_at) >= ?"),
    n("SELECT COUNT(*) AS n FROM inquiries WHERE date(created_at) >= ?"),
    n("SELECT COUNT(*) AS n FROM event_registrations WHERE date(created_at) >= ?"),
  ]);
  return {
    views,
    visitors,
    daily: daily.map((r) => ({ day: String(r.day), views: Number(r.v), visitors: Number(r.u) })),
    pages: pages.map((r) => ({ path: String(r.path), views: Number(r.v) })),
    referrers: referrers.map((r) => ({ host: String(r.referrer), views: Number(r.v) })),
    devices: devices.map((r) => ({ device: String(r.device), views: Number(r.v) })),
    locales: locales.map((r) => ({ locale: String(r.locale), views: Number(r.v) })),
    signups,
    applications,
    inquiries,
    registrations,
  };
}
