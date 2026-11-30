import { ExportLink } from "@/components/admin/ExportLink";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { Badge } from "@/components/ui/badge";
import { requireAdmin } from "@/lib/auth";
import { listCourses, listEnrollments, listUsers } from "@/lib/repo";
import { deleteMemberAction, grantAccessAction, revokeAccessAction } from "../actions";

export default async function StudentsPage() {
  await requireAdmin();
  const [users, courses, enrollments] = await Promise.all([listUsers(), listCourses(), listEnrollments()]);
  const paid = courses.filter((c) => !c.free);
  const students = users.filter((u) => u.role === "student");
  const has = (u: number, c: number) => enrollments.some((e) => e.userId === u && e.courseId === c);

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[36px]">Students</h1>
        <ExportLink kind="students" />
      </div>
      <p className="mb-8 max-w-[640px] text-[14px] text-ash">
        Free courses open for every signed-in student. Grant access to a paid course after you confirm the registration.
      </p>
      {students.length === 0 && <p className="text-mist">No students have signed up yet.</p>}
      <ul className="grid gap-4">
        {students.map((u) => (
          <li key={u.id} data-student={u.email} className="rounded-[20px] border border-white/10 bg-navy-deep p-5">
            <p className="text-[18px]">{u.name} <span className="text-[14px] text-ash">{u.email}</span></p>
            <p className="mt-1 text-[14px] text-mist" data-student-details>
              {[u.jobTitle, u.phone, `joined ${u.createdAt.slice(0, 10)}`, u.newsOk ? "wants news" : ""].filter(Boolean).join(" · ")}
            </p>
            <ul className="mt-4 flex flex-wrap gap-3">
              {paid.map((c) => {
                const on = has(u.id, c.id);
                return (
                  <li key={c.id} className="flex items-center gap-3 rounded-full border border-white/15 py-1 ps-4 pe-1">
                    <span className="text-[14px]">{c.title.en}</span>
                    {on ? <Badge tone="gold">Access</Badge> : <Badge tone="muted">No access</Badge>}
                    <form action={(on ? revokeAccessAction : grantAccessAction).bind(null, u.id, c.id)}>
                      <SubmitButton size="sm" variant={on ? "outline" : "gold"} data-toggle-access pendingText="...">{on ? "Revoke" : "Grant"}</SubmitButton>
                    </form>
                  </li>
                );
              })}
              {paid.length === 0 && <li className="text-[14px] text-ash">No paid courses yet.</li>}
            </ul>
            <details className="mt-4 text-[14px]">
              <summary className="text-ash hover:text-red-300">Delete this member (on their request)</summary>
              <form action={deleteMemberAction.bind(null, u.id)} className="mt-3 flex flex-wrap items-center gap-2" data-delete-member>
                <input name="confirm" placeholder={`Type ${u.email} to confirm`} aria-label="Type the member's email to confirm" className="min-w-[260px] rounded-full border border-white/20 bg-navy px-4 py-2" />
                <SubmitButton size="sm" variant="outline" pendingText="...">Delete account and data</SubmitButton>
              </form>
              <p className="mt-2 text-ash">Removes the account, learning and coaching data, and their photo and video files. Coaches&apos; clients move to the head coach.</p>
            </details>
          </li>
        ))}
      </ul>
    </div>
  );
}
