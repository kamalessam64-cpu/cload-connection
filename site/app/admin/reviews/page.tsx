import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { listPendingReviews } from "@/lib/repo";

export default async function ReviewsPage() {
  await requireAdmin();
  const items = await listPendingReviews();
  return (
    <div>
      <h1 className="mb-2 text-[36px]">Exam reviews</h1>
      <p className="mb-8 max-w-[640px] text-[14px] text-ash">Exams with essay questions wait here. Give points for each essay; the student sees the result at once, and a pass can issue the certificate.</p>
      {items.length === 0 && <p className="text-mist">Nothing waiting for review.</p>}
      <ul className="grid gap-4">
        {items.map((r) => (
          <li key={r.id}>
            <Link href={`/admin/reviews/${r.id}`} data-review={r.id} className="flex flex-wrap items-center justify-between gap-4 rounded-[20px] border border-white/10 bg-navy-deep p-5 transition hover:border-gold">
              <div>
                <p className="text-[18px]">{r.studentName} <span className="text-[14px] text-ash">{r.studentEmail}</span></p>
                <p className="mt-1 text-[14px] text-mist">{r.courseTitle} · {r.lessonTitle}</p>
              </div>
              <span className="text-[13px] text-ash">{r.createdAt} UTC</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
