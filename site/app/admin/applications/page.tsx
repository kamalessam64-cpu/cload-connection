import { ExportLink } from "@/components/admin/ExportLink";
import { Download, Mail, Phone } from "lucide-react";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { Badge } from "@/components/ui/badge";
import { requireAdmin } from "@/lib/auth";
import { APPLICATION_STATUSES, listApplications } from "@/lib/repo";
import { deleteApplicationAction, setApplicationStatusAction } from "../actions";

const TONE = { new: "gold", reviewing: "sky", shortlisted: "sky", rejected: "muted", hired: "gold" } as const;

export default async function ApplicationsPage({ searchParams }: { searchParams: Promise<{ status?: string; job?: string }> }) {
  await requireAdmin();
  const { status, job } = await searchParams;
  const all = await listApplications();
  const jobs = [...new Set(all.map((a) => a.jobTitle || "General application"))];
  const shown = all.filter((a) => (!status || a.status === status) && (!job || (a.jobTitle || "General application") === job));

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[36px]">Job applications</h1>
        <ExportLink kind="applications" />
      </div>
      <p className="mb-6 max-w-[680px] text-[14px] text-ash">
        People apply from the careers page. Add or close roles under Content, Careers. CVs are private: only you can open them. Delete an application when someone asks you to, or once you no longer need it.
      </p>

      <form className="mb-8 flex flex-wrap gap-3 text-[14px]">
        <select name="status" defaultValue={status ?? ""} className="rounded-full border border-white/20 bg-navy px-4 py-2">
          <option value="">All statuses</option>
          {APPLICATION_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select name="job" defaultValue={job ?? ""} className="rounded-full border border-white/20 bg-navy px-4 py-2">
          <option value="">All roles</option>
          {jobs.map((j) => (
            <option key={j} value={j}>
              {j}
            </option>
          ))}
        </select>
        <button className="rounded-full bg-white/10 px-4 py-2 hover:bg-white/20">Filter</button>
      </form>

      {shown.length === 0 && <p className="text-mist">No applications yet.</p>}
      <ul className="grid gap-4">
        {shown.map((a) => (
          <li key={a.id} data-application={a.email} className="rounded-[20px] border border-white/10 bg-navy-deep p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-[19px]">
                  {a.name} <span className="text-[14px] text-ash">· {a.jobTitle || "General application"}</span>
                </p>
                <p className="mt-1 text-[14px] text-mist">
                  {a.currentRole} · {a.city}
                  {a.experienceYears !== undefined ? ` · ${a.experienceYears} years` : ""}
                </p>
                <p className="mt-2 flex flex-wrap gap-4 text-[14px]">
                  <a href={`mailto:${a.email}`} className="inline-flex items-center gap-1.5 text-sky hover:underline">
                    <Mail className="h-4 w-4" aria-hidden="true" />
                    {a.email}
                  </a>
                  <a href={`tel:${a.phone}`} className="inline-flex items-center gap-1.5 text-sky hover:underline" dir="ltr">
                    <Phone className="h-4 w-4" aria-hidden="true" />
                    {a.phone}
                  </a>
                  {a.link && (
                    <a href={a.link} target="_blank" rel="noopener noreferrer" className="text-sky hover:underline">
                      Profile link
                    </a>
                  )}
                  {a.cvMediaId && (
                    <a href={`/api/media/${a.cvMediaId}`} className="inline-flex items-center gap-1.5 text-gold hover:underline" data-cv-link>
                      <Download className="h-4 w-4" aria-hidden="true" />
                      CV
                    </a>
                  )}
                </p>
                {a.certifications && <p className="mt-2 text-[14px] text-ash">Certifications: {a.certifications}</p>}
                {a.message && <p className="mt-2 max-w-[720px] whitespace-pre-line text-[14px] text-mist">“{a.message}”</p>}
                <p className="mt-2 text-[12px] text-ash">Received {a.createdAt.slice(0, 16)} · form in {a.locale === "ar" ? "Arabic" : "English"}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={TONE[a.status]}>{a.status}</Badge>
                <form action={setApplicationStatusAction.bind(null, a.id)} className="flex items-center gap-2">
                  <select name="status" defaultValue={a.status} className="rounded-full border border-white/20 bg-navy px-3 py-1.5 text-[13px]" aria-label="Status">
                    {APPLICATION_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <SubmitButton size="sm" variant="outline" pendingText="..." data-save-status-app>
                    Save
                  </SubmitButton>
                </form>
                <form action={deleteApplicationAction.bind(null, a.id)}>
                  <SubmitButton size="sm" variant="outline" pendingText="..." data-delete-application>
                    Delete
                  </SubmitButton>
                </form>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
