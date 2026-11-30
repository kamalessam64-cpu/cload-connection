import { redirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ClipboardCheck, ChevronRight, History, PlayCircle, Salad } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { getCurrentUser } from "@/lib/auth";
import { activeProgram, coachOf, exercisesById, getIntake, listWorkouts } from "@/lib/coaching-repo";
import { dayIn, formatDay, todayIn } from "@/lib/dates";
import { weeklySummary } from "@/lib/weekly";
import { isDue } from "@/lib/checkins";
import { listCheckins } from "@/lib/checkins-repo";
import { shiftDay, sumMacros } from "@/lib/nutrition";
import { foodLogDays, getNutritionPlan, listFoodLogs } from "@/lib/nutrition-repo";

export const dynamic = "force-dynamic";
export const metadata = { title: "My training | Peak Performers", robots: { index: false } };

/** The client's home: their coach, the active program's days, and when each was last done. */
export default async function TrainPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ welcome?: string; done?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/account?next=${encodeURIComponent(`/${locale}/train`)}`);
  const t = await getTranslations("train");
  const coach = await coachOf(user.id);
  if (!coach) redirect(`/${locale}/coaching`);
  const [intake, program, workouts] = await Promise.all([getIntake(user.id), activeProgram(user.id), listWorkouts(user.id, 200)]);
  if (!intake) redirect(`/${locale}/coaching/intake`);
  const today = todayIn();
  const [nutrition, eaten] = await Promise.all([getNutritionPlan(user.id), listFoodLogs(user.id, today, today)]);
  const kcalToday = sumMacros(eaten).kcal;
  const [recentCheckins, foodDays] = await Promise.all([listCheckins(user.id, 30), foodLogDays(user.id, shiftDay(today, -7 * 27))]);
  const latestCheckin = recentCheckins[0];
  const { current: week, streak } = weeklySummary(today, {
    planned: program?.days.length ?? 0,
    workoutDays: workouts.map((w) => dayIn(w.finishedAt)),
    foodDays,
    checkinWeeks: recentCheckins.map((c) => c.week),
    tracksFood: Boolean(nutrition?.targets),
  });
  const checkinDue = isDue(latestCheckin?.week, today);
  const newReply = Boolean(latestCheckin?.reply);
  const { welcome } = await searchParams;
  const names = program ? await exercisesById([...new Set(program.days.flatMap((d) => d.items.map((i) => i.exerciseId)))]) : new Map();
  const lastDone = (dayKey: string) => workouts.find((w) => w.programId === program?.id && w.dayKey === dayKey)?.finishedAt;
  const nextDay = program?.days.find((d) => !lastDone(d.key)) ?? program?.days.slice().sort((a, b) => (lastDone(a.key) ?? "").localeCompare(lastDone(b.key) ?? ""))[0];

  return (
    <main className="mx-auto max-w-[980px] px-6 py-12 md:py-16" data-train-page>
      <p className="eyebrow chev">{t("eyebrow", { coach: coach.name })}</p>
      <h1 className="athletic mt-3 text-[48px] text-white md:text-[60px] rtl:text-[36px] rtl:md:text-[46px]">{t("title", { name: user.name.split(" ")[0] })}</h1>
      {welcome && (
        <p role="status" className="mt-6 border-s-4 border-emerald-400 bg-emerald-400/10 p-4 text-white" data-welcome>
          {t("welcome", { coach: coach.name })}
        </p>
      )}

      {program && (
        <section className="mt-8 grid grid-cols-3 gap-px border border-white/10 bg-white/10" aria-label={t("weekTitle")} data-week-score>
          {[
            { k: "workouts", v: `${week.workouts}/${week.planned}`, ok: week.workouts >= week.planned },
            { k: "food", v: nutrition?.targets ? `${week.foodDays}/7` : String(week.foodDays), ok: !nutrition?.targets || week.foodDays >= 4 },
            { k: "checkin", v: week.checkin ? "✓" : "—", ok: week.checkin },
          ].map((x) => (
            <div key={x.k} className="bg-navy-deep p-4 text-center" data-score={x.k}>
              <p className={`athletic text-[30px] ${x.ok ? "text-emerald-400" : "text-white"}`} dir="ltr">
                {x.v}
              </p>
              <p className="text-[12px] text-mist">{t(`score.${x.k}`)}</p>
            </div>
          ))}
          <p className="col-span-3 bg-navy-deep px-4 py-3 text-center text-[14px]" data-streak={streak}>
            {week.good ? <span className="font-semibold text-emerald-400">{t("goodWeek")} </span> : null}
            <span className="text-mist">{streak > 0 ? t("streak", { n: streak }) : t("streakStart")}</span>
          </p>
        </section>
      )}

      <Link href="/train/nutrition" className="mt-8 flex items-center gap-4 border border-white/10 bg-navy-deep p-5 transition-colors hover:border-gold" data-nutrition-card>
        <Salad className="h-8 w-8 shrink-0 text-gold" aria-hidden="true" />
        <span className="flex-1">
          <span className="block text-[18px] font-semibold text-white">{t("nutritionTitle")}</span>
          <span className="text-[14px] text-mist">
            {nutrition?.targets ? t("nutritionToday", { kcal: kcalToday, target: nutrition.targets.kcal }) : t("nutritionLog")}
          </span>
        </span>
        <ChevronRight className="h-5 w-5 text-gold rtl:rotate-180" aria-hidden="true" />
      </Link>

      <Link href="/train/checkin" className={`mt-3 flex items-center gap-4 border bg-navy-deep p-5 transition-colors hover:border-gold ${checkinDue ? "border-gold" : "border-white/10"}`} data-checkin-card>
        <ClipboardCheck className="h-8 w-8 shrink-0 text-gold" aria-hidden="true" />
        <span className="flex-1">
          <span className="flex items-center gap-2 text-[18px] font-semibold text-white">
            {t("checkinTitle")}
            {checkinDue && <span className="bg-gold px-2 py-0.5 text-[12px] font-bold uppercase text-navy" data-checkin-due>{t("checkinDue")}</span>}
          </span>
          <span className="text-[14px] text-mist">{checkinDue ? t("checkinAsk") : newReply ? t("checkinReplied") : t("checkinDone")}</span>
        </span>
        <ChevronRight className="h-5 w-5 text-gold rtl:rotate-180" aria-hidden="true" />
      </Link>

      {!program ? (
        <section className="mt-10 border-t-4 border-gold bg-navy-deep p-6 md:p-8" data-waiting>
          <h2 className="athletic text-[28px] text-white rtl:text-[22px]">{t("waitingTitle")}</h2>
          <p className="mt-2 text-mist">{t("waitingBody", { coach: coach.name })}</p>
          <Link href="/coaching/intake" className="btn-line mt-5 !min-h-[42px] !text-[14px]">
            {t("editIntake")}
          </Link>
        </section>
      ) : (
        <>
          <section className="mt-10">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="athletic text-[32px] text-white rtl:text-[26px]" data-program-name>
                  {program.name}
                </h2>
                <p className="text-[14px] text-ash">{t("stats", { n: workouts.length })}</p>
              </div>
              <Link href="/train/history" className="btn-line !min-h-[42px] !text-[14px]">
                <History className="h-4 w-4" aria-hidden="true" /> {t("history")}
              </Link>
            </div>
            {program.notes && <p dir="auto" className="mt-4 whitespace-pre-line border-s-4 border-sky bg-navy-deep p-4 text-mist">{program.notes}</p>}
          </section>

          <ul className="mt-8 grid gap-4">
            {program.days.map((d) => {
              const last = lastDone(d.key);
              const isNext = d.key === nextDay?.key;
              return (
                <li key={d.key}>
                  <Link href={`/train/${d.key}`} data-train-day={d.key} className={`group grid gap-3 border bg-navy-deep p-5 transition-colors hover:border-gold md:grid-cols-[1fr_auto] md:items-center ${isNext ? "border-gold" : "border-white/10"}`}>
                    <span>
                      <span className="flex items-center gap-3">
                        <span className="athletic text-[26px] text-white rtl:text-[22px]">{d.name}</span>
                        {isNext && <span className="bg-gold px-2 py-0.5 text-[12px] font-bold uppercase text-navy">{t("next")}</span>}
                      </span>
                      <span className="mt-1 block text-[14px] capitalize text-mist">
                        {d.items
                          .slice(0, 5)
                          .map((i) => names.get(i.exerciseId)?.name ?? i.exerciseId)
                          .join(" · ")}
                        {d.items.length > 5 ? " …" : ""}
                      </span>
                      <span className="mt-1 block text-[13px] text-ash">{last ? t("lastDone", { date: formatDay(last.slice(0, 10), locale, { day: "numeric", month: "short" }) }) : t("notYet")}</span>
                    </span>
                    <span className="inline-flex items-center gap-2 font-semibold text-gold">
                      <PlayCircle className="h-5 w-5" aria-hidden="true" /> {t("start")}
                      <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <p className="mt-8 text-[14px] text-ash">
            <Link href="/coaching/intake" className="underline-offset-4 hover:text-white hover:underline">
              {t("editIntake")}
            </Link>
          </p>
        </>
      )}
    </main>
  );
}
