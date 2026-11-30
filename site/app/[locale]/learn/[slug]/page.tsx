import { notFound, redirect } from "next/navigation";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { Award, Check } from "lucide-react";
import { OutlineSidebar } from "@/components/CourseOutline";
import { ExamPlayer, type ExamCopy } from "@/components/ExamPlayer";
import { LessonDoneButton } from "@/components/LessonDoneButton";
import { LessonBody, LessonMedia, selfTracking } from "@/components/LessonView";
import { PillButton } from "@/components/PillButton";
import { Progress } from "@/components/ui/progress";
import { Link } from "@/i18n/navigation";
import { canAccessLesson } from "@/lib/access";
import { getCurrentUser } from "@/lib/auth";
import { publicExam } from "@/lib/exam";
import { completedLessonIds, courseProgress, getCourseBySlug, getCurriculum, isEnrolled, listAttempts, listCertificates, resumeLessonId, watchPositions } from "@/lib/repo";

export const dynamic = "force-dynamic";

export default async function LearnPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<{ lesson?: string }>;
}) {
  const { locale, slug } = await params;
  const { lesson: lessonParam } = await searchParams;
  setRequestLocale(locale);
  const lang = locale === "ar" ? "ar" : "en";
  const t = await getTranslations("learn");
  const o = await getTranslations("outline");
  const x = await getTranslations("exam");
  const c = await getTranslations("courses");

  const user = await getCurrentUser();
  const course = await getCourseBySlug(slug, { publishedOnly: user?.role !== "admin" });
  if (!course || !course.id) notFound();

  const curriculum = await getCurriculum(course.id);
  const flat = curriculum.flatMap((m) => m.lessons);
  if (flat.length === 0) {
    return (
      <main className="mx-auto max-w-[1280px] px-6 py-[96px]">
        <h1 className="text-[40px]">{course.title[lang]}</h1>
        <p className="mt-6 text-mist">{t("noLessons")}</p>
        <Link href={`/courses/${slug}`} className="mt-8 inline-block text-gold">{t("back")}</Link>
      </main>
    );
  }

  const doneIds = user ? await completedLessonIds(user.id, course.id) : [];
  const watched = user ? await watchPositions(user.id, course.id) : {};
  // without a lesson in the link, pick up where the person left off
  const resumeId = !lessonParam && user ? await resumeLessonId(user.id, course.id, flat.map((l) => l.id), doneIds) : undefined;
  // the lesson goes in the link, so finishing it at 90% cannot swap it for the next one while it still plays
  if (resumeId !== undefined) redirect(`/${locale}/learn/${slug}?lesson=${resumeId}`);
  const selected = flat.find((l) => String(l.id) === lessonParam) ?? flat.find((l) => l.id === resumeId) ?? flat[0];
  const enrolled = user ? await isEnrolled(user.id, course.id) : false;
  const access = (l: { freePreview: boolean }) =>
    canAccessLesson({ user: user ? { id: user.id, role: user.role } : null, course: { id: course.id!, free: course.free }, lesson: l, enrolled });

  if (!user && !access(selected)) {
    redirect(`/${locale}/account?next=${encodeURIComponent(`/${locale}/learn/${slug}?lesson=${selected.id}`)}`);
  }

  const progress = user ? await courseProgress(user.id, course.id) : { done: 0, total: flat.length, percent: 0, completedAt: undefined };
  const index = flat.findIndex((l) => l.id === selected.id);
  const prev = flat[index - 1];
  const next = flat[index + 1];
  const nextOpen = next && access(next) ? next : undefined;
  const open = access(selected);
  const isDone = doneIds.includes(selected.id);
  const certificate = user ? (await listCertificates(user.id)).find((k) => k.kind === "course" && k.courseId === course.id) : undefined;
  const attempts = user && selected.type === "exam" ? await listAttempts(user.id, selected.id) : [];
  const examCopy = (await getMessages()).exam as ExamCopy;
  const dateFmt = new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-GB", { day: "numeric", month: "short", year: "numeric" });

  return (
    <main className="mx-auto max-w-[1600px] lg:grid lg:grid-cols-[minmax(0,1fr)_380px]">
      <section key={selected.id} className="min-w-0 animate-[fadeIn_0.4s_ease-out]" data-lesson-view={selected.id}>
        {open && (
          <LessonMedia
            lesson={selected}
            lang={lang}
            embedFallback={t("embedFallback")}
            poster={course.coverUrl}
            player={{
              locale,
              slug,
              signedIn: Boolean(user),
              startAt: watched[selected.id] ?? 0,
              initialDone: isDone,
              next: nextOpen ? { href: `/${locale}/learn/${slug}?lesson=${nextOpen.id}`, title: nextOpen.title[lang] } : undefined,
              labels: {
                resumeFrom: o.raw("resumeFrom") as string,
                startOver: o("startOver"),
                speed: o("speed"),
                completed: t("done"),
                upNext: o.raw("upNext") as string,
                playNow: o("playNow"),
                cancel: o("cancel"),
                autoComplete: o("autoComplete"),
                play: o("play"),
                pause: o("pause"),
                mute: o("mute"),
                unmute: o("unmute"),
                fullscreen: o("fullscreen"),
                seek: o("seek"),
              },
            }}
          />
        )}

        <div className="px-6 py-8 md:px-10 md:py-10">
          {progress.completedAt && (
            <p className="mb-6 flex items-center gap-2 border-s-4 border-gold bg-gold/10 px-4 py-3 text-white" data-course-complete>
              <Check className="h-5 w-5 text-gold" strokeWidth={3} aria-hidden="true" />
              {o("completedOn", { date: dateFmt.format(new Date(progress.completedAt.replace(" ", "T") + "Z")) })}
            </p>
          )}
          {certificate && (
            <div data-cert-banner className="mb-6 flex max-w-[640px] flex-wrap items-center gap-4 rounded-[20px] border border-gold/50 bg-gold/10 p-4">
              <Award className="h-7 w-7 text-gold" aria-hidden="true" />
              <p className="flex-1 text-white">{x("certificateReady")}</p>
              <Link href={`/certificates/${certificate.code}`} className="rounded-full bg-gold px-5 py-2 text-[14px] font-semibold text-navy hover:bg-gold-bright">
                {x("viewCertificate")}
              </Link>
            </div>
          )}

          <p className="text-[14px] text-ash">
            {course.title[lang]} · {t("lessonOf", { n: index + 1, total: flat.length } as never)}
          </p>
          <h1 className="mb-6 mt-2 text-[28px] leading-tight md:text-[40px]">{selected.title[lang]}</h1>

          {open ? (
            <>
              <LessonBody lesson={selected} lang={lang} labels={{ download: t("download") }} />
              {selected.type === "exam" &&
                (selected.exam && user ? (
                  <div className="mt-8">
                    <ExamPlayer
                      lessonId={selected.id}
                      locale={locale}
                      slug={slug}
                      lang={lang}
                      exam={publicExam(selected.exam)}
                      attempts={attempts.map((a) => ({ percent: a.percent, passed: a.passed }))}
                      passedBefore={attempts.some((a) => a.passed)}
                      pendingReview={attempts.some((a) => a.status === "review")}
                      certificate={certificate?.code}
                      copy={examCopy}
                    />
                  </div>
                ) : (
                  <p className="mt-8 text-mist">{selected.exam ? x("signIn") : x("notReady")}</p>
                ))}
              <div className="mt-10 flex flex-wrap items-center gap-4 border-t border-white/10 pt-8">
                {user && selected.type === "exam" && <p className="text-[14px] text-ash">{x("passToComplete")}</p>}
                {/* uploaded videos complete themselves at 90%; everything else keeps the button */}
                {user && selected.type !== "exam" && !selfTracking(selected) && (
                  <LessonDoneButton lessonId={selected.id} initialDone={isDone} locale={locale} slug={slug} labels={{ markDone: t("markDone"), done: t("done") }} />
                )}
                <div className="ms-auto flex gap-5 text-[14px] font-semibold">
                  {prev && access(prev) && (
                    <Link href={`/learn/${slug}?lesson=${prev.id}`} className="inline-flex min-h-[44px] items-center text-white/80 hover:text-white">{t("prev")}</Link>
                  )}
                  {nextOpen && (
                    <Link href={`/learn/${slug}?lesson=${nextOpen.id}`} className="inline-flex min-h-[44px] items-center text-gold hover:text-gold-bright">{t("next")}</Link>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div data-locked className="rounded-[20px] border border-white/15 bg-navy-deep p-8">
              <h2 className="text-[24px]">{t("lockedTitle")}</h2>
              <p className="mb-6 mt-3 max-w-[520px] text-mist">{t("lockedBody")}</p>
              <PillButton href="/contact?branch=academy">{c("requestAccess")}</PillButton>
            </div>
          )}
        </div>
      </section>

      <aside className="border-white/10 lg:sticky lg:top-20 lg:max-h-[calc(100vh-5rem)] lg:self-start lg:overflow-y-auto lg:border-s">
        <OutlineSidebar
          slug={slug}
          modules={curriculum}
          progress={{ doneIds, watched, activeId: selected.id, unlocked: access }}
          nextHref={nextOpen ? `/learn/${slug}?lesson=${nextOpen.id}` : undefined}
          summary={
            user ? (
              <div className="mt-3">
                <p className="mb-2 text-[13px] text-ash">{o("progress", { done: progress.done, total: progress.total })}</p>
                <Progress value={progress.percent} label={t("progress")} />
              </div>
            ) : null
          }
        />
      </aside>
    </main>
  );
}
