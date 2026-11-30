import { SubmitButton } from "@/components/admin/SubmitButton";
import { Badge } from "@/components/ui/badge";
import { requireAdmin } from "@/lib/auth";
import { listSeatRequests } from "@/lib/repo";
import { decideRequestAction } from "../actions";

const TONE = { pending: "gold", approved: "sky", declined: "muted" } as const;

export default async function RequestsPage() {
  await requireAdmin();
  const requests = await listSeatRequests();
  return (
    <div>
      <h1 className="mb-2 text-[36px]">Seat requests</h1>
      <p className="mb-8 max-w-[640px] text-[14px] text-ash">Students ask for a seat in a paid course from its page. Approve after you confirm payment; the course unlocks for them at once.</p>
      {requests.length === 0 && <p className="text-mist">No requests yet.</p>}
      <ul className="grid gap-4">
        {requests.map((r) => (
          <li key={r.id} data-request={r.id} className="flex flex-wrap items-center justify-between gap-4 rounded-[20px] border border-white/10 bg-navy-deep p-5">
            <div>
              <p className="text-[18px]">{r.userName} <span className="text-[14px] text-ash">{r.userEmail}</span></p>
              <p className="mt-1 text-[14px] text-mist">{r.courseTitle}</p>
              {r.note && <p className="mt-2 max-w-[560px] text-[14px] text-ash">“{r.note}”</p>}
            </div>
            <div className="flex items-center gap-3">
              <Badge tone={TONE[r.status]}>{r.status}</Badge>
              {r.status !== "approved" && (
                <form action={decideRequestAction.bind(null, r.id, "approved")}>
                  <SubmitButton size="sm" data-approve pendingText="...">Approve</SubmitButton>
                </form>
              )}
              {r.status === "pending" && (
                <form action={decideRequestAction.bind(null, r.id, "declined")}>
                  <SubmitButton size="sm" variant="outline" pendingText="...">Decline</SubmitButton>
                </form>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
