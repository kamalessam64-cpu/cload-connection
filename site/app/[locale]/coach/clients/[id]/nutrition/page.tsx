import { notFound } from "next/navigation";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowLeft } from "lucide-react";
import { NutritionEditor, type NutritionCopy } from "@/components/coaching/NutritionEditor";
import { Link } from "@/i18n/navigation";
import { requireCoachPage } from "@/lib/coach-guard";
import { canCoach, getIntake } from "@/lib/coaching-repo";
import { formatDay, todayIn } from "@/lib/dates";
import { activityFromDays, dailyAverages, goalFromIntake, shiftDay, sumMacros } from "@/lib/nutrition";
import { foodsById, getNutritionPlan, listFoodLogs } from "@/lib/nutrition-repo";
import { getUserById } from "@/lib/repo";

export const dynamic = "force-dynamic";
export const metadata = { title: "Nutrition | Peak Performers", robots: { index: false } };

/** A client's nutrition for their coach: targets, the written meal plan, and the last 7 days of logging. */
export default async function ClientNutritionPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const user = await requireCoachPage(locale, `/${locale}/coach/clients/${id}/nutrition`);
  const clientId = Number(id);
  if (!Number.isInteger(clientId) || !(await canCoach(user, clientId))) notFound();
  const client = await getUserById(clientId);
  if (!client) notFound();
  const t = await getTranslations("coach.nutrition");
  const m = (await getMessages()) as unknown as { coach: { nutrition: { editor: NutritionCopy } } };
  const end = todayIn();
  const start = shiftDay(end, -6);
  const [plan, intake, logs] = await Promise.all([getNutritionPlan(clientId), getIntake(clientId), listFoodLogs(clientId, start, end)]);
  const foods = await foodsById(plan?.meals.flatMap((x) => x.items.map((i) => i.foodId)) ?? []);
  const days = Array.from({ length: 7 }, (_, i) => shiftDay(end, -i));
  const avg = dailyAverages(logs);
  const targets = plan?.targets;

  return (
    <main className="mx-auto max-w-[1180px] px-6 py-12" data-client-nutrition>
      <Link href={`/coach/clients/${clientId}`} className="flex w-fit items-center gap-2 text-[15px] font-semibold text-mist hover:text-white">
        <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" /> {client.name}
      </Link>
      <h1 className="athletic mt-6 text-[44px] text-white rtl:text-[34px]">{t("title", { name: client.name })}</h1>

      <section className="mt-8 border border-white/10 bg-navy-deep p-5" data-week-log>
        <h2 className="athletic text-[24px] text-white rtl:text-[20px]">{t("weekTitle")}</h2>
        {logs.length === 0 ? (
          <p className="mt-2 text-mist">{t("noLogs")}</p>
        ) : (
          <>
            <p className="mt-1 text-[14px] text-mist">{t("average", { days: avg.days, kcal: avg.avg.kcal, protein: avg.avg.protein })}</p>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[520px] text-[14px]">
                <thead>
                  <tr className="border-b border-white/10 text-[12px] uppercase text-ash">
                    <th className="py-2 text-start font-semibold">{t("day")}</th>
                    <th className="font-semibold">kcal</th>
                    <th className="font-semibold">P</th>
                    <th className="font-semibold">C</th>
                    <th className="font-semibold">F</th>
                    <th className="font-semibold">{t("items")}</th>
                  </tr>
                </thead>
                <tbody>
                  {days.map((d) => {
                    const list = logs.filter((l) => l.day === d);
                    const s = sumMacros(list);
                    const off = targets && list.length > 0 && Math.abs(s.kcal - targets.kcal) > targets.kcal * 0.15;
                    return (
                      <tr key={d} className="border-b border-white/5 text-center" data-log-day={d}>
                        <td className="py-2 text-start text-white">{formatDay(d, locale, { weekday: "short", day: "numeric", month: "short" })}</td>
                        <td className={off ? "text-gold" : "text-mist"}>{list.length ? `${s.kcal}${targets ? ` / ${targets.kcal}` : ""}` : "—"}</td>
                        <td className="text-mist">{list.length ? `${s.protein}${targets ? ` / ${targets.protein}` : ""}` : "—"}</td>
                        <td className="text-mist">{list.length ? s.carbs : "—"}</td>
                        <td className="text-mist">{list.length ? s.fat : "—"}</td>
                        <td className="text-ash">{list.length || ""}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      <div className="mt-10">
        <NutritionEditor
          locale={locale}
          clientId={clientId}
          initial={{ targets: plan?.targets ?? null, meals: plan?.meals ?? [], notes: plan?.notes ?? "" }}
          foods={Object.fromEntries([...foods].map(([k, f]) => [k, { ...f, coachId: undefined, custom: Boolean(f.coachId) }]))}
          defaults={{ age: intake?.data.age, heightCm: intake?.data.heightCm, weightKg: intake?.data.weightKg, activity: activityFromDays(intake?.data.daysPerWeek), goal: goalFromIntake(intake?.data.goal) }}
          copy={m.coach.nutrition.editor}
        />
      </div>
    </main>
  );
}
