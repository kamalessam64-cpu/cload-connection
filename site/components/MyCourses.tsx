import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Award, BookOpen } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Link } from "@/i18n/navigation";
import type { Course } from "@/content/courses";
import { cn } from "@/lib/utils";

export type MyCourseRow = {
  course: Course;
  progress: { done: number; total: number; percent: number; completedAt?: string };
  failed: boolean;
  certificate?: string;
};

type Status = "progress" | "completed" | "failed";

function Card({ row, status, lang, t }: { row: MyCourseRow; status: Status; lang: "ar" | "en"; t: Awaited<ReturnType<typeof getTranslations<"myCourses">>> }) {
  const { course, progress } = row;
  const ribbon = status === "completed" ? t("ribbonDone") : status === "failed" ? t("ribbonFailed") : progress.done === 0 ? t("ribbonNew") : t("ribbonProgress", { percent: progress.percent });
  return (
    <li className="flex flex-col border border-white/10 bg-navy-deep" data-mycourse={course.slug} data-mycourse-status={status}>
      <Link href={`/learn/${course.slug}`} className="group block" aria-label={course.title[lang]}>
        <div className="relative aspect-[16/9] overflow-hidden bg-navy">
          {course.coverUrl ? (
            <Image src={course.coverUrl} alt="" fill sizes="(min-width: 1024px) 400px, 100vw" className="object-cover object-[50%_30%] transition-transform duration-500 group-hover:scale-105" unoptimized={course.coverUrl.startsWith("/api/")} />
          ) : (
            <BookOpen className="absolute inset-0 m-auto h-12 w-12 text-gold/60" aria-hidden="true" />
          )}
          <span
            className={cn(
              "absolute inset-x-0 bottom-0 py-1.5 text-center text-[13px] font-bold uppercase tracking-wide",
              status === "completed" ? "bg-emerald-600 text-white" : status === "failed" ? "bg-red-700 text-white" : "bg-gold text-navy",
            )}
          >
            {ribbon}
          </span>
        </div>
      </Link>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-[22px] leading-tight">{course.title[lang]}</h3>
        {progress.total > 0 && (
          <p className="mt-2 text-[14px] text-ash">
            {progress.done}/{progress.total} {t("lessons")}
          </p>
        )}
        {status === "progress" && progress.total > 0 && <Progress value={progress.percent} className="mt-3" label={course.title[lang]} />}
        <div className="mt-auto flex flex-wrap gap-3 pt-5">
          {status === "completed" && row.certificate ? (
            <Link href={`/certificates/${row.certificate}`} className="inline-flex min-h-[44px] items-center gap-2 border border-gold px-4 text-[14px] font-semibold text-gold hover:bg-gold hover:text-navy">
              <Award className="h-4 w-4" aria-hidden="true" />
              {t("certificate")}
            </Link>
          ) : status === "failed" ? (
            <Link href="/contact?branch=academy" className="inline-flex min-h-[44px] items-center border border-white/30 px-4 text-[14px] font-semibold text-white hover:border-gold">
              {t("askRetake")}
            </Link>
          ) : (
            <Link href={`/learn/${course.slug}`} className="inline-flex min-h-[44px] items-center bg-gold px-4 text-[14px] font-semibold text-navy hover:bg-gold-bright">
              {status === "completed" ? t("review") : progress.done === 0 ? t("start") : t("continue")}
            </Link>
          )}
        </div>
      </div>
    </li>
  );
}

/** The person's courses, grouped the way they think about them: still going, finished (by year), and exams not passed. */
export async function MyCourses({ rows, lang }: { rows: MyCourseRow[]; lang: "ar" | "en" }) {
  const t = await getTranslations("myCourses");
  const status = (r: MyCourseRow): Status => (r.progress.completedAt ? "completed" : r.failed ? "failed" : "progress");
  const going = rows.filter((r) => status(r) === "progress").sort((a, b) => b.progress.percent - a.progress.percent);
  const failed = rows.filter((r) => status(r) === "failed");
  const done = rows.filter((r) => status(r) === "completed").sort((a, b) => (b.progress.completedAt ?? "").localeCompare(a.progress.completedAt ?? ""));
  const years = [...new Set(done.map((r) => r.progress.completedAt!.slice(0, 4)))];

  const group = (title: string, list: MyCourseRow[], s: Status, key: string) =>
    list.length > 0 && (
      <section key={key} className="mt-12" data-mycourses-group={key}>
        <h2 className="mb-6 text-[24px]">{title}</h2>
        <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {list.map((r) => (
            <Card key={r.course.slug} row={r} status={s} lang={lang} t={t} />
          ))}
        </ul>
      </section>
    );

  return (
    <>
      {group(t("inProgress"), going, "progress", "progress")}
      {years.map((y) => group(t("completedIn", { year: y }), done.filter((r) => r.progress.completedAt!.startsWith(y)), "completed", `completed-${y}`))}
      {group(t("notPassed"), failed, "failed", "failed")}
    </>
  );
}
