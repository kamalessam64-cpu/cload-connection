import { ExportLink } from "@/components/admin/ExportLink";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { Badge } from "@/components/ui/badge";
import { requireAdmin } from "@/lib/auth";
import { listInquiries } from "@/lib/repo";
import { setInquiryHandledAction } from "../actions";

export default async function InboxPage() {
  await requireAdmin();
  const items = await listInquiries();
  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[36px]">Inbox</h1>
        <ExportLink kind="inquiries" />
      </div>
      <p className="mb-8 max-w-[640px] text-[14px] text-ash">Messages sent from the contact form and the course pages. Reply by email, then mark them done.</p>
      {items.length === 0 && <p className="text-mist">No messages yet.</p>}
      <ul className="grid gap-4">
        {items.map((i) => (
          <li key={i.id} data-inquiry={i.id} className={`rounded-[20px] border bg-navy-deep p-5 ${i.handled ? "border-white/5 opacity-60" : "border-white/15"}`}>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-[18px]">{i.name} <a href={`mailto:${i.email}`} className="text-[14px] text-sky underline">{i.email}</a>{i.phone && <a href={`tel:${i.phone}`} dir="ltr" className="ms-3 text-[14px] text-sky underline">{i.phone}</a>}</p>
                <p className="mt-1 text-[13px] text-ash">{i.branch} · {i.createdAt} UTC</p>
              </div>
              <div className="flex items-center gap-3">
                {i.handled ? <Badge tone="muted">Done</Badge> : <Badge tone="gold">New</Badge>}
                <form action={setInquiryHandledAction.bind(null, i.id, !i.handled)}>
                  <SubmitButton size="sm" variant="outline" pendingText="...">{i.handled ? "Reopen" : "Mark done"}</SubmitButton>
                </form>
              </div>
            </div>
            <p className="mt-4 whitespace-pre-wrap text-mist">{i.message}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
