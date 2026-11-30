import { redirect } from "next/navigation";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowLeft, ChevronLeft, ChevronRight, Trash2 } from "lucide-react";
import { FoodLogger, type LoggerCopy } from "@/components/coaching/FoodLogger";
import { Link } from "@/i18n/navigation";
import { getCurrentUser } from "@/lib/auth";
import { coachOf } from "@/lib/coaching-repo";
import { formatDay, hourIn, todayIn } from "@/lib/dates";
import { dailyAverages, foodName, isDay, LOG_MEALS, macrosFor, progress, shiftDay, sumMacros, type LogMeal } from "@/lib/nutrition";
import { foodsById, getNutritionPlan, listFoodLogs } from "@/lib/nutrition-repo";
import { cn } from "@/lib/utils";
import { deleteFoodLogAction, logPlanMealAction } from "../actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Nutrition | Peak Performers", robots: { index: false } };

const mealByHour = (h: number): LogMeal => (h < 11 ? "breakfast" : h < 16 ? "lunch" : h < 21 ? "dinner" : "snacks");
const mealByTime = (time: string, fallback: LogMeal): LogMeal => (time ? mealByHour(Number(time.slice(0, 2))) : fallback);

/** The client's day: targets and how close they are, what they ate by meal, and the coach's meal plan. */
export default async function NutritionPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ day?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/account?next=${encodeURIComponent(`/${locale}/train/nutrition`)}`);
  const coach = await coachOf(user.id);
  if (!coach) redirect(`/${locale}/coaching`);
  const t = await getTranslations("train.nutrition");
  const m = (await getMessages()) as unknown as { train: { nutrition: { logger: LoggerCopy } } };
  const copy = m.train.nutrition.logger;
  const today = todayIn();
  const asked = (await searchParams).day;
  const day = isDay(asked) && asked <= today ? asked : today;
  const [plan, entries, week] = await Promise.all([getNutritionPlan(user.id), listFoodLogs(user.id, day, day), listFoodLogs(user.id, shiftDay(today, -6), today)]);
  const planFoods = await foodsById([...(plan?.meals.flatMap((x) => x.items.map((i) => i.foodId)) ?? []), ...entries.map((e) => e.foodId)]);
  const total = sumMacros(entries);
  const targets = plan?.targets;
  const pct = targets ? progress(total, targets) : null;
  const avg = dailyAverages(week);
  const defaultMeal = day === today ? mealByHour(hourIn()) : "snacks";
  const bars = (["kcal", "protein", "carbs", "fat", "fiber"] as const).filter((k) => !targets || targets[k] > 0);

  return (
    <main className="mx-auto max-w-[980px] px-4 py-10 md:px-6" data-nutrition-page>
      <Link href="/train" className="flex w-fit items-center gap-2 text-[15px] font-semibold text-mist hover:text-white">
        <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" /> {t("back")}
      </Link>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="athletic text-[44px] text-white rtl:text-[34px]">{t("title")}</h1>
        <nav className="flex items-center gap-2" aria-label={t("dayNav")}>
          <Link href={`/train/nutrition?day=${shiftDay(day, -1)}`} aria-label={t("prevDay")} className="p-2 text-mist hover:text-white" data-prev-day>
            <ChevronLeft className="h-5 w-5 rtl:rotate-180" />
          </Link>
          <span className="min-w-[150px] text-center text-white" data-day={day}>
            {day === today ? t("today") : formatDay(day, locale, { weekday: "long", day: "numeric", month: "short" })}
          </span>
          {day < today ? (
            <Link href={`/train/nutrition?day=${shiftDay(day, 1)}`} aria-label={t("nextDay")} className="p-2 text-mist hover:text-white">
              <ChevronRight className="h-5 w-5 rtl:rotate-180" />
            </Link>
          ) : (
            <span className="w-9" />
          )}
        </nav>
      </div>

      <section className="mt-6 border-t-4 border-gold bg-navy-deep p-5" data-day-totals>
        {!targets && <p className="mb-3 text-[14px] text-mist">{t("noTargets", { coach: coach.name })}</p>}
        <div className="grid gap-3">
          {bars.map((k) => {
            const v = total[k];
            const p = pct?.[k] ?? 0;
            return (
              <div key={k} data-bar={k}>
                <div className="flex justify-between text-[14px]">
                  <span className="text-white">{t(`macro.${k}`)}</span>
                  <span className="text-mist" dir="ltr">
                    {v}
                    {targets ? ` / ${targets[k]}` : ""} {k === "kcal" ? "kcal" : "g"}
                  </span>
                </div>
                {targets && (
                  <div className="mt-1 h-2 bg-white/10" role="progressbar" aria-valuenow={p} aria-valuemin={0} aria-valuemax={100} aria-label={t(`macro.${k}`)}>
                    <div className={cn("h-full", p > 110 ? "bg-red-400" : p >= 90 ? "bg-emerald-400" : "bg-gold")} style={{ width: `${Math.min(100, p)}%` }} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
        {targets && targets.waterL > 0 && <p className="mt-4 text-[13px] text-ash">{t("water", { l: targets.waterL })}</p>}
      </section>

      <section className="mt-8">
        <FoodLogger locale={locale} day={day} defaultMeal={defaultMeal} copy={copy} />
      </section>

      <section className="mt-8 grid gap-5" data-day-log>
        {LOG_MEALS.map((meal) => {
          const list = entries.filter((e) => e.meal === meal);
          if (!list.length) return null;
          const s = sumMacros(list);
          return (
            <div key={meal} data-log-group={meal}>
              <h2 className="flex items-baseline justify-between border-b border-white/10 pb-2">
                <span className="athletic text-[22px] text-white rtl:text-[19px]">{copy.meals[meal]}</span>
                <span className="text-[13px] text-ash" dir="ltr">
                  {s.kcal} kcal · P {s.protein}
                </span>
              </h2>
              <ul>
                {list.map((e) => (
                  <li key={e.id} className="flex items-center gap-3 border-b border-white/5 py-2.5" data-log-entry={e.foodId}>
                    <span className="flex-1">
                      <span className="block text-[15px] text-white">{planFoods.get(e.foodId) ? foodName(planFoods.get(e.foodId)!, locale) : e.name}</span>
                      <span className="text-[12px] text-ash" dir="ltr">
                        {e.grams ? `${e.grams} g · ` : ""}
                        {e.kcal} kcal · P {e.protein} · C {e.carbs} · F {e.fat}
                      </span>
                    </span>
                    <form action={deleteFoodLogAction.bind(null, locale, e.id)}>
                      <button aria-label={t("remove")} className="p-2 text-ash hover:text-red-300" data-remove-entry>
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </form>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
        {entries.length === 0 && <p className="text-mist">{t("empty")}</p>}
      </section>

      {plan && (plan.meals.length > 0 || plan.notes) && (
        <section className="mt-12" data-meal-plan>
          <h2 className="athletic text-[30px] text-white rtl:text-[24px]">{t("planTitle", { coach: coach.name })}</h2>
          {plan.notes && <p dir="auto" className="mt-3 whitespace-pre-line border-s-4 border-sky bg-navy-deep p-4 text-mist">{plan.notes}</p>}
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {plan.meals.map((pm) => {
              const items = pm.items.flatMap((i) => {
                const f = planFoods.get(i.foodId);
                return f ? [{ i, f, mac: macrosFor(f, i.grams) }] : [];
              });
              const s = sumMacros(items.map((x) => x.mac));
              return (
                <div key={pm.key} className="flex flex-col border border-white/10 bg-navy-deep p-4" data-plan-meal={pm.key}>
                  <p className="flex items-baseline justify-between gap-2">
                    <span className="text-[18px] font-semibold text-white">{pm.name}</span>
                    {pm.time && <span className="text-[13px] text-ash" dir="ltr">{pm.time}</span>}
                  </p>
                  <ul className="mt-2 grid gap-1 text-[14px] text-mist">
                    {items.map(({ i, f }) => (
                      <li key={i.key}>
                        {foodName(f, locale)} <span className="text-ash" dir="ltr">· {i.portion || `${i.grams} g`}</span>
                      </li>
                    ))}
                  </ul>
                  {pm.notes && <p dir="auto" className="mt-2 whitespace-pre-line text-[13px] text-sky">{pm.notes}</p>}
                  <p className="mt-3 text-[12px] text-ash" dir="ltr">
                    {s.kcal} kcal · P {s.protein} · C {s.carbs} · F {s.fat}
                  </p>
                  {items.length > 0 && (
                    <form action={logPlanMealAction.bind(null, locale, day, pm.key)} className="mt-auto flex gap-2 pt-3">
                      <select name="meal" defaultValue={mealByTime(pm.time, defaultMeal)} aria-label={copy.meal} className="border-2 border-white/15 bg-navy px-2 py-1.5 text-[13px] text-white">
                        {LOG_MEALS.map((x) => (
                          <option key={x} value={x}>
                            {copy.meals[x]}
                          </option>
                        ))}
                      </select>
                      <button className="btn-line !min-h-[38px] !text-[13px]" data-log-plan-meal>
                        {t("logMeal")}
                      </button>
                    </form>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {avg.days > 0 && (
        <p className="mt-10 text-[14px] text-ash" data-week-average>
          {t("weekAverage", { days: avg.days, kcal: avg.avg.kcal, protein: avg.avg.protein })}
        </p>
      )}
      <p className="mt-4 text-[12px] text-ash">{t("credit")}</p>
    </main>
  );
}
