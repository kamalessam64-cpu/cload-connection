import { getLocale, getTranslations } from "next-intl/server";
import { Check, ChevronDown, ChevronRight, Lock, Play } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { CurriculumModule, Lesson } from "@/lib/repo";
import { clock } from "@/lib/video";
import { cn } from "@/lib/utils";

type Translate = Awaited<ReturnType<typeof getTranslations<"outline">>>;
export type StepState = "done" | "active" | "started" | "open" | "locked";

export type OutlineProgress = {
  doneIds: number[];
  /** seconds watched per lesson */
  watched: Record<number, number>;
  activeId?: number;
  unlocked: (l: Lesson) => boolean;
};

function stateOf(l: Lesson, p: OutlineProgress): StepState {
  if (!p.unlocked(l)) return "locked";
  if (p.doneIds.includes(l.id)) return "done";
  if (p.activeId === l.id) return "active";
  return (p.watched[l.id] ?? 0) > 5 ? "started" : "open";
}

/** "Video 7:59 · Required", or the minutes the admin typed when the real length is not known. */
function lessonMeta(l: Lesson, t: Translate, watched?: number): string {
  const length = l.durationSec ? clock(l.durationSec) : l.durationMin ? t("minutes", { n: l.durationMin }) : "";
  const parts = [[t(`type.${l.type}`), length].filter(Boolean).join(" ")];
  if (watched && watched > 5 && l.durationSec && watched < l.durationSec * 0.9) parts.push(t("watchedTo", { time: clock(watched) }));
  return parts.join(" · ");
}

export function StepDot({ state, size = "md" }: { state: StepState; size?: "sm" | "md" }) {
  const box = size === "sm" ? "h-6 w-6" : "h-8 w-8";
  const icon = size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4";
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative z-10 flex shrink-0 items-center justify-center rounded-full",
        box,
        state === "done" && "bg-gold text-navy",
        (state === "active" || state === "started") && "border-2 border-gold bg-navy text-gold",
        state === "open" && "border-2 border-white/30 bg-navy",
        state === "locked" && "border-2 border-white/15 bg-navy text-ash",
      )}
    >
      {state === "done" ? <Check className={icon} strokeWidth={3} /> : state === "locked" ? <Lock className={icon} /> : state === "active" || state === "started" ? <Play className={icon} /> : null}
    </span>
  );
}

function StepRow({ slug, lesson, state, meta, t, lang, compact }: { slug: string; lesson: Lesson; state: StepState; meta: string; t: Translate; lang: "ar" | "en"; compact?: boolean }) {
  const body = (
    <span className="flex min-w-0 flex-1 flex-col">
      <span className={cn("font-semibold leading-snug", compact ? "text-[15px]" : "text-[17px]", state === "locked" ? "text-ash" : state === "active" ? "text-gold" : "text-white")}>{lesson.title[lang]}</span>
      <span className="mt-0.5 text-[13px] text-ash">{meta}</span>
      {!compact && (
        <span className="mt-1 text-[12px] font-semibold uppercase tracking-wide text-mist">
          {lesson.required ? t("required") : t("optional")}
          {lesson.freePreview && state !== "done" ? <span className="ms-2 text-sky">{t("preview")}</span> : null}
        </span>
      )}
    </span>
  );
  return (
    <li className="relative flex gap-3" data-lesson={lesson.id} data-step={state}>
      <StepDot state={state} size={compact ? "sm" : "md"} />
      {state === "locked" ? (
        <span className="flex min-w-0 flex-1" aria-label={`${lesson.title[lang]}, ${t("locked")}`}>{body}</span>
      ) : (
        <Link href={`/learn/${slug}?lesson=${lesson.id}`} className="flex min-h-[44px] min-w-0 flex-1 rounded-[8px] hover:bg-white/5" aria-current={state === "active" ? "step" : undefined}>
          {body}
        </Link>
      )}
    </li>
  );
}

/** The course page outline: each module with its number tile and description, and its lessons as a timeline. */
export async function CourseOutline({ slug, modules, progress }: { slug: string; modules: CurriculumModule[]; progress: OutlineProgress }) {
  const t = await getTranslations("outline");
  const lang = (await getLocale()) === "ar" ? "ar" : "en";
  return (
    <ol className="grid" data-outline>
      {modules.map((m, i) => {
        const moduleDone = m.lessons.length > 0 && m.lessons.every((l) => !l.required || progress.doneIds.includes(l.id));
        return (
          <li key={m.id} className="grid gap-6 border-t border-white/10 py-10 first:border-t-0 first:pt-0 md:grid-cols-[96px_minmax(0,1fr)_minmax(0,1.15fr)] md:gap-8" data-module={m.id} data-module-done={moduleDone}>
            <span aria-hidden="true" className={cn("athletic flex h-20 w-20 items-center justify-center text-[40px] md:h-24 md:w-24", moduleDone ? "bg-gold text-navy" : "border border-gold/50 bg-navy-deep text-gold")}>
              {i + 1}
            </span>
            <div>
              <h3 className="flex items-start gap-2 text-[24px] leading-tight">
                {moduleDone && <Check className="mt-1 h-6 w-6 shrink-0 text-gold" strokeWidth={3} aria-label={t("moduleDone")} />}
                {m.title[lang]}
              </h3>
              {m.description[lang] && <p className="mt-3 whitespace-pre-line text-mist">{m.description[lang]}</p>}
            </div>
            <ul className="relative grid gap-5 before:absolute before:bottom-4 before:start-[15px] before:top-4 before:w-[2px] before:bg-white/15">
              {m.lessons.map((l) => (
                <StepRow key={l.id} slug={slug} lesson={l} state={stateOf(l, progress)} meta={lessonMeta(l, t, progress.watched[l.id])} t={t} lang={lang} />
              ))}
            </ul>
          </li>
        );
      })}
    </ol>
  );
}

/** The outline beside the lesson player: back link, the next step, and each module folded except the current one. */
export async function OutlineSidebar({
  slug,
  modules,
  progress,
  nextHref,
  summary,
}: {
  slug: string;
  modules: CurriculumModule[];
  progress: OutlineProgress;
  nextHref?: string;
  summary?: React.ReactNode;
}) {
  const t = await getTranslations("outline");
  const lang = (await getLocale()) === "ar" ? "ar" : "en";
  return (
    <nav aria-label={t("title")} className="bg-navy-deep" data-outline-sidebar>
      <div className="border-b border-white/10 p-5">
        <Link href={`/courses/${slug}`} className="inline-flex min-h-[32px] items-center gap-1 text-[14px] text-ash hover:text-white">
          <ChevronRight className="h-4 w-4 rotate-180 rtl:rotate-0" aria-hidden="true" />
          {t("back")}
        </Link>
        <p className="mt-1 text-[24px] font-semibold text-white">{t("title")}</p>
        {summary}
        {nextHref && (
          <Link href={nextHref} className="mt-4 inline-flex min-h-[44px] items-center gap-2 border border-gold px-4 font-semibold text-gold hover:bg-gold hover:text-navy" data-next-step>
            {t("nextStep")}
            <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          </Link>
        )}
      </div>
      {modules.map((m, i) => {
        const current = m.lessons.some((l) => l.id === progress.activeId);
        const doneCount = m.lessons.filter((l) => progress.doneIds.includes(l.id)).length;
        return (
          <details key={m.id} open={current} className="group border-b border-white/10" data-sidebar-module={m.id}>
            <summary className="flex min-h-[52px] cursor-pointer items-center gap-3 px-5 py-3 font-semibold text-white hover:bg-white/5">
              <span className="text-gold">{i + 1}.</span>
              <span className="flex-1">{m.title[lang]}</span>
              <span className="text-[12px] font-normal text-ash">
                {doneCount}/{m.lessons.length}
              </span>
              <ChevronDown className="h-4 w-4 shrink-0 text-gold transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <ul className="relative grid gap-3 px-5 pb-5 pt-1 before:absolute before:bottom-6 before:start-[31px] before:top-3 before:w-[2px] before:bg-white/10">
              {m.lessons.map((l) => (
                <StepRow key={l.id} slug={slug} lesson={l} state={stateOf(l, progress)} meta={lessonMeta(l, t, progress.watched[l.id])} t={t} lang={lang} compact />
              ))}
            </ul>
          </details>
        );
      })}
    </nav>
  );
}
