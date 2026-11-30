import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowLeft, PlayCircle, Search } from "lucide-react";
import { CustomExerciseForm, type ExerciseFormCopy } from "@/components/coaching/CustomExerciseForm";
import { Link } from "@/i18n/navigation";
import { requireCoachPage, scopeOf } from "@/lib/coach-guard";
import { exercisesById, listCustomExercises } from "@/lib/coaching-repo";
import { BODY_PARTS, libraryCount, searchExercises } from "@/lib/exercises";
import { VideoPlayer } from "@/components/VideoPlayer";
import { VideoUpload, type VideoUploadCopy } from "@/components/VideoUpload";
import { VIDEO_MAX_MB } from "@/lib/video";
import { setMediaAction } from "../actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Exercises | Peak Performers", robots: { index: false } };

/** The exercise library for coaches: search, read the steps, attach a demo video, or add an exercise. */
export default async function ExercisesPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ q?: string; body?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await requireCoachPage(locale, `/${locale}/coach/exercises`);
  const t = await getTranslations("coach.library");
  const m = (await getMessages()) as unknown as { coach: { library: { form: ExerciseFormCopy; parts: Record<string, string>; upload: VideoUploadCopy & { replace: string } } } };
  const { q = "", body = "" } = await searchParams;
  const custom = await listCustomExercises(scopeOf(user));
  const hits = searchExercises(q.slice(0, 80), { bodyPart: body || undefined, extra: custom, limit: 30 });
  const withMedia = await exercisesById(hits.map((h) => h.id), user.id);
  const parts = m.coach.library.parts;

  return (
    <main className="mx-auto max-w-[1180px] px-6 py-12" data-exercises-page>
      <Link href="/coach" className="inline-flex items-center gap-2 text-[15px] font-semibold text-mist hover:text-white">
        <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" /> {t("back")}
      </Link>
      <h1 className="athletic mt-6 text-[48px] text-white rtl:text-[36px]">{t("title")}</h1>
      <p className="mt-2 max-w-[760px] text-mist">{t("intro", { n: libraryCount(), own: custom.length })}</p>

      <form className="mt-8 flex flex-wrap gap-3" role="search">
        <label className="flex min-w-[240px] flex-1 items-center gap-2 border-2 border-white/15 bg-navy px-3 focus-within:border-gold">
          <Search className="h-5 w-5 text-ash" aria-hidden="true" />
          <input name="q" defaultValue={q} placeholder={t("search")} aria-label={t("search")} className="min-w-0 flex-1 bg-transparent py-3 text-white outline-none" data-library-search />
        </label>
        <select name="body" defaultValue={body} aria-label={t("allParts")} className="border-2 border-white/15 bg-navy px-3 py-3 text-white">
          <option value="">{t("allParts")}</option>
          {BODY_PARTS.map((p) => (
            <option key={p} value={p}>
              {parts[p] ?? p}
            </option>
          ))}
        </select>
        <button className="btn-solid">{t("find")}</button>
      </form>

      <div className="mt-10 grid gap-10 lg:grid-cols-[1.4fr_1fr]">
        <section>
          {hits.length === 0 ? (
            <p className="text-mist">{t("noResults")}</p>
          ) : (
            <ul className="grid gap-3" data-library-results>
              {hits.map((h) => {
                const media = withMedia.get(h.id)?.media ?? h.media;
                return (
                  <li key={h.id} className="border border-white/10 bg-navy-deep">
                    <details>
                      <summary className="flex cursor-pointer items-center gap-3 p-4">
                        <span className="flex-1">
                          <span className="block capitalize text-white">{h.name}</span>
                          <span className="text-[12px] text-ash">{[parts[h.bodyPart] ?? h.bodyPart, h.equipment, h.target].filter(Boolean).join(" · ")}</span>
                        </span>
                        {h.coachId && <span className="bg-sky/20 px-2 py-0.5 text-[12px] font-bold uppercase text-sky">{t("yours")}</span>}
                        {media && <PlayCircle className="h-5 w-5 text-gold" aria-label={t("hasVideo")} />}
                      </summary>
                      <div className="border-t border-white/10 p-4">
                        {h.steps.length > 0 && (
                          <ol className="grid list-decimal gap-1.5 ps-5 text-[14px] text-mist" dir="ltr">
                            {h.steps.map((s, i) => (
                              <li key={i}>{s}</li>
                            ))}
                          </ol>
                        )}
                        {media && (
                          <div className="mt-3 max-w-[560px]" data-demo>
                            <VideoPlayer value={media} title={h.name} playLabel={t("watch")} openLabel={t("watch")} />
                          </div>
                        )}
                        {(!h.coachId || h.coachId === user.id || user.role === "admin") && (
                          <div className="mt-4">
                            <VideoUpload endpoint={`/api/coach/demo?exercise=${h.id}`} maxMb={VIDEO_MAX_MB.demo} copy={m.coach.library.upload} label={media?.startsWith("/api/media/") ? m.coach.library.upload.replace : m.coach.library.upload.choose} />
                          </div>
                        )}
                        {!h.coachId && (
                          <form action={setMediaAction.bind(null, locale, h.id)} className="mt-4 flex flex-wrap gap-2">
                            <input name="media" type="url" dir="ltr" defaultValue={media?.startsWith("https://") ? media : ""} placeholder="https://" aria-label={t("videoLink")} className="min-w-0 flex-1 border-2 border-white/15 bg-navy px-3 py-2 text-[14px] text-white" />
                            <button className="btn-line !min-h-[40px] !text-[13px]">{t("saveVideo")}</button>
                          </form>
                        )}
                      </div>
                    </details>
                  </li>
                );
              })}
            </ul>
          )}
          <p className="mt-6 text-[12px] text-ash">{t("credit")}</p>
        </section>
        <aside className="h-fit border-t-4 border-gold bg-navy-deep p-6">
          <CustomExerciseForm locale={locale} parts={BODY_PARTS} copy={{ ...m.coach.library.form, parts }} />
        </aside>
      </div>
    </main>
  );
}
