import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import Image from "next/image";
import { Check } from "lucide-react";
import { CoachesSection } from "@/components/CoachesSection";
import { ConsultBlock } from "@/components/ConsultBlock";
import { CourseCard } from "@/components/CourseCard";
import { CourseOutline } from "@/components/CourseOutline";
import { EnrollCard, type EnrollState } from "@/components/EnrollCard";
import { Reveal } from "@/components/motion/Reveal";
import { Accordion } from "@/components/ui/accordion";
import { Tabs } from "@/components/ui/tabs";
import { Link } from "@/i18n/navigation";
import { canAccessLesson } from "@/lib/access";
import { getCurrentUser } from "@/lib/auth";
import { priceView, statusLine, toCardItem } from "@/lib/courseItems";
import { JsonLd } from "@/components/JsonLd";
import { course as courseLd, faqPage } from "@/lib/structured-data";
import { completedLessonIds, courseProgress, getCourseBySlug, getCurriculum, getSeatRequest, isEnrolled, listCourses, watchPositions } from "@/lib/repo";
import { pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  const c = await getCourseBySlug(slug, { publishedOnly: true });
  if (!c) return {};
  const lang = locale === "ar" ? "ar" : "en";
  const t = await getTranslations({ locale, namespace: "courses" });
  return pageMetadata(locale, `/courses/${slug}`, `${c.title[lang]} | Peak Performers`, c.summary[lang] || t("intro"));
}

export default async function CoursePage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const user = await getCurrentUser();
  const course = await getCourseBySlug(slug, { publishedOnly: user?.role !== "admin" });
  if (!course) notFound();
  const lang = locale === "ar" ? "ar" : "en";
  const t = await getTranslations("courses");
  const e = await getTranslations("enroll");
  const tab = await getTranslations("tabs");
  const f = await getTranslations("faq");
  const learn = await getTranslations("learn");
  const o = await getTranslations("outline");

  const curriculum = await getCurriculum(course.id);
  const lessons = curriculum.flatMap((m) => m.lessons);
  const hasLessons = lessons.length > 0;
  const enrolled = user ? await isEnrolled(user.id, course.id) : false;
  const access = (l: { freePreview: boolean }) =>
    canAccessLesson({ user: user ? { id: user.id, role: user.role } : null, course: { id: course.id, free: course.free }, lesson: l, enrolled });
  const canOpenCourse = Boolean(user && (user.role === "admin" || course.free || enrolled));
  const progress = user && hasLessons ? await courseProgress(user.id, course.id) : undefined;
  const doneIds = user && hasLessons ? await completedLessonIds(user.id, course.id) : [];
  const watched = user && hasLessons ? await watchPositions(user.id, course.id) : {};
  const seat = user && !course.free ? await getSeatRequest(user.id, course.id) : undefined;
  const nextPath = encodeURIComponent(`/${locale}/courses/${slug}`);

  // what the side card offers, in order of what the visitor can do right now
  let state: EnrollState;
  if (canOpenCourse && hasLessons) {
    state = { kind: "open", href: `/learn/${slug}`, label: progress && progress.done > 0 ? t("continueLearning") : t("startLearning"), progress };
  } else if (course.free && hasLessons) {
    state = { kind: "signin", href: `/account?next=${encodeURIComponent(`/${locale}/learn/${slug}`)}`, label: t("signInToStart") };
  } else if (course.free) {
    state = { kind: "ask", label: t("askNext") };
  } else if (!user) {
    state = { kind: "signin", href: `/account?next=${nextPath}`, label: e("signinToReserve") };
  } else if (canOpenCourse) {
    state = { kind: "ask", label: t("askNext") };
  } else {
    state = { kind: "request", previous: seat?.status };
  }

  const count = (type: string) => lessons.filter((l) => l.type === type).length;
  const minutes = lessons.reduce((s, l) => s + (l.durationMin ?? 0), 0);
  const includes = [
    ...(hasLessons ? [e("lessons", { n: lessons.length } as never)] : [e("outlineOnly")]),
    ...(count("video") ? [e("videos", { n: count("video") } as never)] : []),
    ...(count("article") ? [e("articles", { n: count("article") } as never)] : []),
    ...(count("file") ? [e("files", { n: count("file") } as never)] : []),
    ...(minutes ? [e("minutes", { n: minutes } as never)] : []),
    e("formats", { f: course.format.map((x) => t(`format.${x}`)).join(" / ") } as never),
    ...(course.certificate ? [e("certificate")] : []),
  ];

  const outline = (
    <div className={`grid gap-10 ${course.modules.length > 1 ? "md:grid-cols-3 md:gap-0" : ""}`}>
      {course.modules.map((m, i) => (
        <div key={m.title.en} data-module className={`md:px-6 ${i > 0 ? "md:border-s md:border-gold/40" : "md:ps-0"}`}>
          <div className="mb-5 h-[3px] w-12 bg-gold" />
          <h3 className="text-[22px] leading-tight">{m.title[lang]}</h3>
          <ul className="mt-5 space-y-3 text-mist">
            {m.items[lang].map((x) => (
              <li key={x} className="flex gap-3">
                <span aria-hidden="true" className="mt-[0.7em] h-[6px] w-[6px] shrink-0 rounded-full bg-sky" />
                <span>{x}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );

  const overview = (
    <div className="grid gap-12">
      <section>
        <h2 className="mb-8 text-[30px] leading-tight md:text-[38px]">{t("learn")}</h2>
        {course.modules.length > 0 ? (
          outline
        ) : (
          <ul className="grid gap-3 text-mist">
            {curriculum.map((m) => (
              <li key={m.id} data-module className="flex gap-3">
                <span aria-hidden="true" className="mt-[0.7em] h-[6px] w-[6px] shrink-0 rounded-full bg-sky" />
                {m.title[lang]}
              </li>
            ))}
          </ul>
        )}
      </section>
      {course.audience[lang] && (
        <section>
          <h2 className="mb-4 text-[24px]">{e("whoFor")}</h2>
          <p className="max-w-[640px] text-[18px] text-mist">{course.audience[lang]}</p>
        </section>
      )}
      {course.source && (
        <a href={course.source} target="_blank" rel="noopener noreferrer" className="w-fit text-[14px] text-sky underline-offset-4 hover:underline">
          {t("announcement")}
        </a>
      )}
    </div>
  );

  const curriculumTab = hasLessons ? (
    <CourseOutline slug={slug} modules={curriculum} progress={{ doneIds, watched, unlocked: access }} />
  ) : (
    <div className="grid gap-8">
      <p className="max-w-[560px] text-mist">{t("lessonsPreparing")}</p>
      {course.modules.length > 0 && outline}
    </div>
  );

  const faq = (
    <Accordion
      itemAttr="data-faq"
      items={(["1", "2", "3"] as const).map((n) => ({ id: n, title: f(`q${n}`), content: <p className="max-w-[640px] text-mist">{f(`a${n}`)}</p> }))}
    />
  );

  const others = (await listCourses({ publishedOnly: true })).filter((c) => c.slug !== slug).slice(0, 3);

  return (
    <main>
      <JsonLd
        data={[
          courseLd({ ...course, title: course.title[lang], summary: course.summary[lang] }, lang),
          ...[faqPage((["1", "2", "3"] as const).map((n) => ({ question: f(`q${n}`), answer: f(`a${n}`) })))].filter((x): x is NonNullable<typeof x> => x !== null),
        ]}
      />
      {progress?.completedAt && (
        <p className="flex items-center justify-center gap-2 bg-gold/15 px-6 py-3 text-center text-white" data-course-complete>
          <Check className="h-5 w-5 text-gold" strokeWidth={3} aria-hidden="true" />
          {o("completedOn", { date: new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-GB", { day: "numeric", month: "short", year: "numeric" }).format(new Date(progress.completedAt.replace(" ", "T") + "Z")) })}
        </p>
      )}
      <div className="relative overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute -top-40 end-[-10rem] h-[30rem] w-[30rem] rounded-full bg-electric/20 blur-[120px]" />
        <div className="relative mx-auto grid max-w-[1280px] gap-10 px-6 pb-16 pt-10 lg:grid-cols-[1fr_380px] lg:gap-14 lg:pt-14">
          <div className="min-w-0">
            <nav aria-label="Breadcrumb" className="mb-8 text-[14px] text-ash">
              <Link href="/courses" className="hover:text-white">{e("breadcrumb")}</Link>
              <span className="mx-2">/</span>
              <span className="text-white/80">{course.title[lang]}</span>
            </nav>
            <div className="animate-[fadeIn_0.7s_ease-out]">
              {course.coverUrl && (
                <div className="relative mb-8 aspect-[16/9] w-full max-w-[420px] overflow-hidden border border-white/10" data-course-cover>
                  <Image src={course.coverUrl} alt="" fill priority sizes="420px" className="object-cover object-[50%_30%]" unoptimized={course.coverUrl.startsWith("/api/")} />
                </div>
              )}
              <h1 className="max-w-[820px] text-[40px] leading-[1.05] tracking-[-1.6px] md:text-[64px] md:tracking-[-2.4px]">{course.title[lang]}</h1>
              <p className="mt-6 max-w-[640px] text-[20px] leading-relaxed text-white/90">{course.summary[lang]}</p>
              <div className="mt-7 flex flex-wrap gap-2">
                {course.format.map((x) => (
                  <span key={x} className="rounded-full border border-white/30 px-3 py-1 text-[13px]">{t(`format.${x}`)}</span>
                ))}
                {course.certificate && <span className="rounded-full border border-white/30 px-3 py-1 text-[13px]">{t("certificate")}</span>}
                {course.free && <span className="rounded-full border border-gold px-3 py-1 text-[13px] text-gold">{t("freeLabel")}</span>}
                {!course.published && <span className="rounded-full border border-red-400/60 px-3 py-1 text-[13px] text-red-300">Draft</span>}
              </div>
            </div>

            <div className="mt-14">
              <Tabs
                tabs={[
                  // the outline comes first once there are lessons to follow, as on the lesson pages
                  ...(hasLessons
                    ? [
                        { id: "curriculum", label: tab("curriculum"), content: curriculumTab },
                        { id: "overview", label: tab("overview"), content: overview },
                      ]
                    : [
                        { id: "overview", label: tab("overview"), content: overview },
                        { id: "curriculum", label: tab("curriculum"), content: curriculumTab },
                      ]),
                  { id: "instructor", label: tab("instructor"), content: <div className="-mx-6"><CoachesSection /></div> },
                  { id: "faq", label: tab("faq"), content: faq },
                ]}
              />
            </div>
          </div>

          <div className="lg:row-span-2">
            <EnrollCard
              courseId={course.id}
              locale={locale}
              slug={slug}
              price={priceView(course, t, locale)}
              status={statusLine(course, t, locale)}
              includes={includes}
              state={state}
              copy={{
                includes: e("includes"),
                requestSeat: e("requestSeat"),
                notePlaceholder: e("notePlaceholder"),
                sending: e("sending"),
                pending: e("pending"),
                declined: e("declined"),
                askQuestion: e("askQuestion"),
                progress: learn("progress"),
              }}
            />
          </div>
        </div>
      </div>

      <Reveal>
        <ConsultBlock />
      </Reveal>

      {others.length > 0 && (
        <section className="mx-auto max-w-[1280px] px-6 pb-[80px]">
          <Reveal>
            <h2 className="mb-8 text-[28px]">{t("otherCourses")}</h2>
          </Reveal>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {others.map((c, i) => (
              <Reveal key={c.slug} delay={i * 0.08} className="h-full">
                <CourseCard item={toCardItem(c, t, locale, i)} />
              </Reveal>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
