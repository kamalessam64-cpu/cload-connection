import { SubmitButton } from "@/components/admin/SubmitButton";
import { Badge } from "@/components/ui/badge";
import { requireAdmin } from "@/lib/auth";
import { listClients, listCoachProfiles } from "@/lib/coaching-repo";
import { listUsers } from "@/lib/repo";
import { decideCoachAction, reassignClientAction } from "../actions";

const TONE = { pending: "gold", approved: "sky", rejected: "muted" } as const;

export default async function CoachesPage() {
  const admin = await requireAdmin();
  const [coaches, clients, users] = await Promise.all([listCoachProfiles(), listClients(null), listUsers()]);
  const approved = [
    ...users.filter((u) => u.role === "admin").map((u) => ({ id: u.id, name: `${u.name} (Peak)` })),
    ...coaches.filter((c) => c.status === "approved").map((c) => ({ id: c.userId, name: c.name })),
  ].filter((c, i, all) => all.findIndex((x) => x.id === c.id) === i);

  return (
    <div>
      <h1 className="mb-2 text-[36px]">Coaches</h1>
      <p className="mb-8 max-w-[700px] text-[14px] text-ash">
        Coaches apply from the Online Coaching page. Approving one gives them the coach dashboard and a private invite link for their clients. Each coach sees only their own clients; you see everyone.
      </p>

      <h2 className="mb-4 text-[22px]">Coach applications and coaches</h2>
      {coaches.length === 0 && <p className="mb-10 text-mist">No coach has applied yet.</p>}
      <ul className="mb-12 grid gap-4">
        {coaches
          .filter((c) => c.userId !== admin.id)
          .map((c) => (
            <li key={c.userId} data-coach={c.email} className="rounded-[20px] border border-white/10 bg-navy-deep p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-[18px]">
                    {c.name} <span className="text-[14px] text-ash">{c.email}</span> {c.phone && <span className="text-[14px] text-ash" dir="ltr">· {c.phone}</span>}
                  </p>
                  <p className="mt-1 text-[14px] text-mist">
                    {[c.specialty, c.city, c.experienceYears !== undefined ? `${c.experienceYears} years` : "", c.certifications].filter(Boolean).join(" · ")}
                  </p>
                  {c.bio && <p className="mt-2 max-w-[720px] whitespace-pre-line text-[14px] text-ash">{c.bio}</p>}
                  <p className="mt-2 text-[12px] text-ash">
                    {c.clients} clients · applied {c.createdAt.slice(0, 10)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={TONE[c.status]}>{c.status}</Badge>
                  {c.status !== "approved" && (
                    <form action={decideCoachAction.bind(null, c.userId, "approved")}>
                      <SubmitButton size="sm" pendingText="..." data-approve-coach>
                        Approve
                      </SubmitButton>
                    </form>
                  )}
                  {c.status !== "rejected" && (
                    <form action={decideCoachAction.bind(null, c.userId, "rejected")}>
                      <SubmitButton size="sm" variant="outline" pendingText="...">
                        {c.status === "approved" ? "Remove coach" : "Reject"}
                      </SubmitButton>
                    </form>
                  )}
                </div>
              </div>
            </li>
          ))}
      </ul>

      <h2 className="mb-4 text-[22px]">Clients ({clients.length})</h2>
      {clients.length === 0 && <p className="text-mist">No coaching clients yet.</p>}
      <ul className="grid gap-2">
        {clients.map((c) => (
          <li key={c.id} data-admin-client={c.email} className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 py-3 text-[14px]">
            <span>
              {c.name} <span className="text-ash">{c.email}</span>
              {c.healthFlag && <span className="ms-2 rounded-full bg-red-500/20 px-2 py-0.5 text-[12px] text-red-300">health check</span>}
              <span className="block text-[12px] text-ash">
                {c.activeProgram ? `Program: ${c.activeProgram}` : "No program yet"} · {c.intakeAt ? "intake done" : "no intake yet"} · {c.workouts7d} workouts this week
              </span>
            </span>
            <form action={reassignClientAction.bind(null, c.id)} className="flex items-center gap-2">
              <select name="coachId" defaultValue={c.coachId} aria-label="Coach" className="rounded-full border border-white/20 bg-navy px-3 py-1.5">
                {approved.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
              <SubmitButton size="sm" variant="outline" pendingText="...">
                Move
              </SubmitButton>
            </form>
          </li>
        ))}
      </ul>
    </div>
  );
}
