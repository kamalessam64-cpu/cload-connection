import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { siteStats } from "@/lib/repo";

const RANGES = [7, 30, 90] as const;

function daysAgo(n: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - (n - 1));
  return d.toISOString().slice(0, 10);
}

function Bars({ rows }: { rows: { label: string; value: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="grid gap-2">
      {rows.map((r) => (
        <li key={r.label} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 text-[14px]">
          <span className="relative overflow-hidden rounded-[6px] bg-white/5 px-3 py-1.5">
            <span className="absolute inset-y-0 start-0 bg-gold/25" style={{ width: `${(r.value / max) * 100}%` }} aria-hidden="true" />
            <span className="relative block truncate">{r.label}</span>
          </span>
          <span className="tabular-nums text-mist">{r.value}</span>
        </li>
      ))}
      {rows.length === 0 && <li className="text-[14px] text-ash">No data yet.</li>}
    </ul>
  );
}

/** Visits and sign-ups at a glance. Counted without cookies or IP addresses (see the privacy policy). */
export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  await requireAdmin();
  const wanted = Number((await searchParams).days);
  const days = (RANGES as readonly number[]).includes(wanted) ? wanted : 30;
  const since = daysAgo(days);
  const s = await siteStats(since);

  // fill missing days so the chart shows quiet days as zero
  const byDay = new Map(s.daily.map((d) => [d.day, d]));
  const series = Array.from({ length: days }, (_, i) => {
    const day = daysAgo(days - i);
    return { day, visitors: byDay.get(day)?.visitors ?? 0, views: byDay.get(day)?.views ?? 0 };
  });
  const peak = Math.max(1, ...series.map((d) => d.visitors));

  const cards = [
    { label: "Visitors", value: s.visitors, hint: "counted once per day" },
    { label: "Page views", value: s.views },
    { label: "New accounts", value: s.signups, href: "/admin/students" },
    { label: "Job applications", value: s.applications, href: "/admin/applications" },
    { label: "Inquiries", value: s.inquiries, href: "/admin/inbox" },
    { label: "Event sign-ups", value: s.registrations, href: "/admin/registrations" },
  ];

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[36px]">Visitors</h1>
        <nav className="flex gap-2 text-[14px]" aria-label="Range">
          {RANGES.map((r) => (
            <Link key={r} href={`/admin/analytics?days=${r}`} className={r === days ? "rounded-full bg-gold px-4 py-1.5 font-semibold text-navy" : "rounded-full border border-white/20 px-4 py-1.5 hover:border-gold"}>
              {r} days
            </Link>
          ))}
        </nav>
      </div>
      <p className="mb-8 max-w-[720px] text-[14px] text-ash">
        Private statistics from this site only: no cookies, no IP addresses, nothing shared with other companies. Visitors who ask not to be tracked are not counted.
      </p>

      <div className="mb-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-stat-cards>
        {cards.map((c) => {
          const inner = (
            <>
              <p className="text-[13px] uppercase tracking-[0.1em] text-ash">{c.label}</p>
              <p className="mt-2 text-[40px] font-semibold tabular-nums text-white" data-stat={c.label}>
                {c.value}
              </p>
              {c.hint && <p className="text-[12px] text-ash">{c.hint}</p>}
            </>
          );
          return c.href ? (
            <Link key={c.label} href={c.href} className="rounded-[18px] border border-white/10 bg-navy-deep p-5 hover:border-gold">
              {inner}
            </Link>
          ) : (
            <div key={c.label} className="rounded-[18px] border border-white/10 bg-navy-deep p-5">
              {inner}
            </div>
          );
        })}
      </div>

      <section className="mb-10 rounded-[18px] border border-white/10 bg-navy-deep p-5">
        <h2 className="mb-4 text-[18px]">Visitors per day</h2>
        <div className="flex h-[160px] items-end gap-[3px]" role="img" aria-label={`Visitors per day over the last ${days} days`}>
          {series.map((d) => (
            <div key={d.day} className="group relative flex-1">
              <div className="rounded-t-[3px] bg-gold/80 transition-colors group-hover:bg-gold" style={{ height: `${Math.max(2, (d.visitors / peak) * 150)}px` }} />
              <span className="pointer-events-none absolute bottom-full start-1/2 z-10 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded bg-black px-2 py-1 text-[12px] group-hover:block">
                {d.day}: {d.visitors} visitors, {d.views} views
              </span>
            </div>
          ))}
        </div>
        <div className="mt-2 flex justify-between text-[12px] text-ash">
          <span>{series[0]?.day}</span>
          <span>{series[series.length - 1]?.day}</span>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-[18px] border border-white/10 bg-navy-deep p-5">
          <h2 className="mb-4 text-[18px]">Most visited pages</h2>
          <Bars rows={s.pages.map((p) => ({ label: p.path, value: p.views }))} />
        </section>
        <section className="rounded-[18px] border border-white/10 bg-navy-deep p-5">
          <h2 className="mb-4 text-[18px]">Where visitors come from</h2>
          <Bars rows={s.referrers.map((r) => ({ label: r.host, value: r.views }))} />
          <p className="mt-3 text-[12px] text-ash">Direct visits and links shared in apps like WhatsApp usually show no source.</p>
        </section>
        <section className="rounded-[18px] border border-white/10 bg-navy-deep p-5">
          <h2 className="mb-4 text-[18px]">Devices</h2>
          <Bars rows={s.devices.map((d) => ({ label: d.device, value: d.views }))} />
        </section>
        <section className="rounded-[18px] border border-white/10 bg-navy-deep p-5">
          <h2 className="mb-4 text-[18px]">Language</h2>
          <Bars rows={s.locales.map((l) => ({ label: l.locale === "ar" ? "Arabic" : l.locale === "en" ? "English" : "Other", value: l.views }))} />
        </section>
      </div>
    </div>
  );
}
