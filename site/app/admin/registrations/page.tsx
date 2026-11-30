import { ExportLink } from "@/components/admin/ExportLink";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { getEvents, isPastEvent } from "@/lib/content";
import { listRegistrations } from "@/lib/repo";

export default async function RegistrationsPage() {
  await requireAdmin();
  const [events, regs] = await Promise.all([getEvents(), listRegistrations()]);
  const onSite = events.filter((e) => !e.link);

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[36px]">Event sign-ups</h1>
        <ExportLink kind="registrations" />
      </div>
      <p className="mb-8 max-w-[680px] text-[14px] text-ash">
        Events with no outside link take registrations on the site. Add or edit events under{" "}
        <Link href="/admin/content/events" className="text-gold underline">
          Content, Events
        </Link>
        .
      </p>
      {onSite.length === 0 && <p className="text-mist">No events take registrations on the site yet.</p>}
      <div className="grid gap-6">
        {onSite.map((e) => {
          const list = regs.filter((r) => r.eventId === e.id);
          return (
            <section key={e.id} data-registrations={e.id} className="rounded-[20px] border border-white/10 bg-navy-deep p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <h2 className="text-[20px]">{e.title.en}</h2>
                <p className="text-[14px] text-ash">
                  {e.month}
                  {e.day ? `-${String(e.day).padStart(2, "0")}` : ""} · {list.length}
                  {e.seats !== undefined ? ` / ${e.seats}` : ""} registered{isPastEvent(e) ? " · past" : ""}
                </p>
              </div>
              {list.length > 0 && (
                <ul className="mt-4 grid gap-1 text-[14px]">
                  {list.map((r) => (
                    <li key={r.userEmail} className="flex justify-between border-b border-white/5 py-1.5">
                      <span>{r.userName}</span>
                      <a href={`mailto:${r.userEmail}`} className="text-ash hover:text-white">
                        {r.userEmail}
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
