import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth";
import { listCourses } from "@/lib/repo";
import { cn } from "@/lib/utils";

export default async function AdminHome() {
  await requireAdmin();
  const courses = await listCourses();
  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <h1 className="text-[36px]">Courses</h1>
        <Link href="/admin/courses/new" data-new-course className={cn(buttonVariants({ variant: "gold" }))}>New course</Link>
      </div>
      <ul className="grid gap-4">
        {courses.map((c) => (
          <li key={c.id}>
            <Link href={`/admin/courses/${c.id}`} data-admin-course={c.slug} className="flex flex-wrap items-center justify-between gap-4 rounded-[20px] border border-white/10 bg-navy-deep p-5 transition hover:border-gold">
              <div>
                <p className="text-[20px]">{c.title.en}</p>
                <p className="text-[14px] text-ash">/{c.slug} · {c.lessonCount} lessons</p>
              </div>
              <div className="flex gap-2">
                {c.free && <Badge tone="sky">Free</Badge>}
                <Badge tone={c.published ? "gold" : "muted"}>{c.published ? "Published" : "Draft"}</Badge>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
