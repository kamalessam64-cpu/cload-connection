import Image from "next/image";
import { notFound } from "next/navigation";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowLeft, Award, Clock, Download, ExternalLink, GraduationCap, ListChecks, PlayCircle, Timer } from "lucide-react";
import { ExamPlayer, type ExamCopy } from "@/components/ExamPlayer";
import { HubCard } from "@/components/hub/HubCard";
import { ReaderSize } from "@/components/hub/ReaderSize";
import { SectionHead } from "@/components/PageHero";
import { Link } from "@/i18n/navigation";
import { JsonLd } from "@/components/JsonLd";
import { article as articleLd } from "@/lib/structured-data";
import { getCurrentUser } from "@/lib/auth";
import { getArticle, getArticles } from "@/lib/content";
import { formatDay } from "@/lib/dates";
import { examSeconds, parseExam, publicExam } from "@/lib/exam";
import { hubCardItem } from "@/lib/hubItems";
import { outline, readingMinutes, renderMarkdown } from "@/lib/markdown";
import { getArticleCertificate, listArticleAttempts } from "@/lib/repo";
import { pageMetadata } from "@/lib/seo";
import { startArticleExamAction, submitArticleExamAction } from "../actions";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ locale: string; id: string }> };

export async function generateMetadata({ params }: Params) {
  const { locale, id } = await params;
  const a = await getArticle(id);
  if (!a) return {};
  const lang = locale === "ar" ? "ar" : "en";
  return pageMetadata(locale, `/hub/${id}`, `${a.title[lang]} | Peak Performers`, a.summary[lang], a.image && !a.image.startsWith("/api/") ? a.image : undefined);
}

/** YouTube links play on the page; other video links open where they live. */
function youtubeEmbed(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.hostname.endsWith("youtu.be")) return `https://www.youtube-nocookie.com/embed/${u.pathname.slice(1)}`;
    if (u.hostname.endsWith("youtube.com")) {
      const v = u.searchParams.get("v") ?? (u.pathname.startsWith("/shorts/") ? u.pathname.split("/")[2] : null);
      return v ? `https://www.youtube-nocookie.com/embed/${v}` : null;
    }
  } catch {}
  return null;
}

/**
 * Easy-reading article: large text with an adjustable size, a contents list, photos with full captions,
 * and an exam at the end. Passing the exam issues a verifiable certificate.
 */
export default async function HubItemPage({ params }: Params) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const lang = locale === "ar" ? "ar" : "en";
  const t = await getTranslations("hub");
  const [a, all, user] = await Promise.all([getArticle(id), getArticles(), getCurrentUser()]);
  if (!a) notFound();

  const body = a.body[lang];
  const sections = outline(body);
  const minutes = readingMinutes(body);
  const embed = a.kind === "video" && a.link ? youtubeEmbed(a.link) : null;
  const exam = parseExam(a.exam);
  const [attempts, certificate] = user && exam ? await Promise.all([listArticleAttempts(user.id, a.id), getArticleCertificate(user.id, a.id)]) : [[], undefined];
  const examCopy = (await getMessages()).exam as ExamCopy;
  const related = all.filter((x) => x.id !== a.id && (x.topic === a.topic || x.kind === a.kind)).slice(0, 3);
  const caption = [a.imageAlt?.[lang], a.imageCredit].filter(Boolean);

  return (
    <main>
      <JsonLd data={articleLd({ ...a, title: a.title[lang], summary: a.summary[lang] }, lang)} />
      <header className="relative isolate overflow-hidden">
        {a.image && <Image src={a.image} alt="" fill priority sizes="100vw" className="-z-20 object-cover opacity-30 blur-[3px]" unoptimized={a.image.startsWith("/api/")} />}
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-navy/60 via-navy/85 to-navy" />
        <div className="mx-auto max-w-[1180px] px-6 pb-10 pt-14 md:pt-20">
          <Link href="/hub" className="inline-flex items-center gap-2 text-[15px] font-semibold text-mist hover:text-white">
            <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            {t("back")}
          </Link>
          <div className="mt-8">
            <p className="eyebrow chev">
              {t(`kinds.${a.kind}`)} · {t(`topics.${a.topic}`)}
            </p>
          </div>
          <h1 className="athletic mt-4 max-w-[980px] text-[44px] text-white md:text-[72px] rtl:text-[34px] rtl:md:text-[52px]">{a.title[lang]}</h1>
          <p className="mt-6 max-w-[760px] text-[20px] leading-relaxed text-mist md:text-[22px]">{a.summary[lang]}</p>
          <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3 text-[15px] text-ash">
            {a.author && (
              <span>
                {t("by")} <span className="font-semibold text-white">{a.author}</span>
              </span>
            )}
            <span>{formatDay(a.date, locale)}</span>
            {body && (
              <span className="inline-flex items-center gap-1.5" data-read-time>
                <Clock className="h-4 w-4 text-gold" aria-hidden="true" />
                {t("minutes", { n: minutes })}
              </span>
            )}
            {exam && (
              <a href="#exam" className="inline-flex items-center gap-1.5 font-semibold text-gold hover:text-gold-bright" data-jump-exam>
                <GraduationCap className="h-4 w-4" aria-hidden="true" />
                {t("examAtEnd")}
              </a>
            )}
          </div>
        </div>
      </header>

      <div id="reader" className="reader mx-auto grid max-w-[1180px] gap-12 px-6 pb-16 lg:grid-cols-[1fr_260px]">
        <article data-hub-body className="min-w-0">
          {embed ? (
            <div className="mb-10 aspect-video overflow-hidden border border-white/10">
              <iframe src={embed} title={a.title[lang]} className="h-full w-full" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowFullScreen loading="lazy" />
            </div>
          ) : a.image ? (
            <figure className="mb-10" data-cover>
              <div className="relative aspect-[16/9] overflow-hidden">
                <Image src={a.image} alt={a.imageAlt?.[lang] ?? ""} fill sizes="(min-width: 1024px) 860px, 100vw" className="object-cover" unoptimized={a.image.startsWith("/api/")} />
              </div>
              {caption.length > 0 && (
                <figcaption className="mt-3 text-[14px] leading-relaxed text-ash">
                  {a.imageAlt?.[lang]}
                  {a.imageCredit && (
                    <>
                      {" "}
                      {a.imageCreditUrl ? (
                        <a href={a.imageCreditUrl} target="_blank" rel="noopener noreferrer" className="underline-offset-4 hover:text-white hover:underline">
                          {a.imageCredit}
                        </a>
                      ) : (
                        a.imageCredit
                      )}
                    </>
                  )}
                </figcaption>
              )}
            </figure>
          ) : null}

          {body && <div className="prose-peak" dangerouslySetInnerHTML={{ __html: renderMarkdown(body, locale) }} />}

          {(a.link && !embed) || a.file ? (
            <div className="mt-10 flex flex-wrap gap-3">
              {a.link && !embed && (
                <a href={a.link} target="_blank" rel="noopener noreferrer" className="btn-solid" data-hub-link>
                  {a.kind === "video" ? <PlayCircle className="h-5 w-5" aria-hidden="true" /> : <ExternalLink className="h-5 w-5" aria-hidden="true" />}
                  {a.kind === "video" ? t("watch") : t("open")}
                </a>
              )}
              {a.file && (
                <a href={a.file} className="btn-line" data-hub-download download>
                  <Download className="h-5 w-5" aria-hidden="true" />
                  {t("download")}
                </a>
              )}
            </div>
          ) : null}

          {exam && (
            <section id="exam" className="mt-16 scroll-mt-28 border-t-4 border-gold bg-navy-deep p-6 md:p-10" data-article-exam>
              <p className="eyebrow chev">{t("examEyebrow")}</p>
              <h2 className="athletic mt-3 text-[40px] text-white md:text-[52px] rtl:text-[30px] rtl:md:text-[38px]">{t("examTitle")}</h2>
              <ul className="mt-6 grid gap-3 text-[16px] text-mist sm:grid-cols-3">
                <li className="flex items-center gap-2">
                  <ListChecks className="h-5 w-5 text-gold" aria-hidden="true" />
                  {t("examQuestions", { n: exam.questions.length })}
                </li>
                <li className="flex items-center gap-2">
                  <Timer className="h-5 w-5 text-gold" aria-hidden="true" />
                  {t("examMinutes", { n: Math.max(1, Math.ceil(examSeconds(exam) / 60)) })}
                </li>
                <li className="flex items-center gap-2">
                  <Award className="h-5 w-5 text-gold" aria-hidden="true" />
                  {t("examPass", { n: exam.passMark })}
                </li>
              </ul>
              <div className="mt-8">
                {user ? (
                  <ExamPlayer
                    lessonId={0}
                    locale={locale}
                    slug={a.id}
                    lang={lang}
                    exam={publicExam(exam)}
                    attempts={attempts.map((x) => ({ percent: x.percent, passed: x.passed }))}
                    passedBefore={attempts.some((x) => x.passed)}
                    pendingReview={false}
                    certificate={certificate?.code}
                    copy={examCopy}
                    startAction={startArticleExamAction.bind(null, a.id)}
                    submitAction={submitArticleExamAction.bind(null, a.id, locale)}
                  />
                ) : (
                  <div className="grid gap-4" data-exam-signin>
                    <p className="text-[17px] text-white">{t("examSignIn")}</p>
                    <Link href={`/account?next=${encodeURIComponent(`/${locale}/hub/${a.id}#exam`)}`} className="btn-solid w-fit">
                      {t("examSignInCta")}
                    </Link>
                  </div>
                )}
              </div>
            </section>
          )}
        </article>

        <aside className="order-first lg:order-none">
          <div className="grid gap-8 lg:sticky lg:top-28">
            {body && <ReaderSize target="reader" label={t("textSize")} sizes={{ s: t("sizeSmall"), m: t("sizeNormal"), l: t("sizeLarge") }} />}
            {sections.length > 2 && (
              <nav aria-label={t("contents")} className="hidden lg:block" data-contents>
                <p className="eyebrow chev">{t("contents")}</p>
                <ol className="mt-4 grid gap-2 border-s border-white/10 ps-4 text-[14px]">
                  {sections.map((s) => (
                    <li key={s.id}>
                      <a href={`#${s.id}`} className="block text-mist hover:text-gold">
                        {s.text}
                      </a>
                    </li>
                  ))}
                  {exam && (
                    <li>
                      <a href="#exam" className="block font-semibold text-gold hover:text-gold-bright">
                        {t("examTitle")}
                      </a>
                    </li>
                  )}
                </ol>
              </nav>
            )}
          </div>
        </aside>
      </div>

      {related.length > 0 && (
        <section className="border-t border-white/10 bg-navy-deep/40">
          <div className="mx-auto max-w-[1280px] px-6 py-16">
            <SectionHead eyebrow={t("eyebrow")} title={t("related")} />
            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {related.map((r) => (
                <HubCard key={r.id} item={hubCardItem(r, t, locale)} />
              ))}
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
