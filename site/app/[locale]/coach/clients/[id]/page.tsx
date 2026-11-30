import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AlertTriangle, ArrowLeft, Mail, Phone } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { requireCoachPage } from "@/lib/coach-guard";
import { HEALTH_QUESTIONS, TEMPLATES } from "@/lib/coaching";
import { activeProgram, canCoach, exercisesById, getIntake, listPrograms, listWorkouts } from "@/lib/coaching-repo";
import { formatDay, todayIn } from "@/lib/dates";
import { listCheckins } from "@/lib/checkins-repo";
import { dailyAverages, shiftDay } from "@/lib/nutrition";
import { getNutritionPlan, listFoodLogs } from "@/lib/nutrition-repo";
import { getUserById } from "@/lib/repo";
import { assignSelectedAction, newProgramAction } from "../../actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Client | Peak Performers", robots: { index: false } };

/** One client for their coach: contact, intake answers, the active program, and recent workouts. */
export default async function ClientPage({ params, searchParams }: { params: Promise<{ locale: string; id: string }>; searchParams: Promise<{ assigned?: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const user = await requireCoachPage(locale, `/${locale}/coach/clients/${id}`);
  const clientId = Number(id);
  if (!Number.isInteger(clientId) || !(await canCoach(user, clientId))) notFound();
  const t = await getTranslations("coach");
  const it = await getTranslations("coaching.intake");
  const lang = locale === "ar" ? "ar" : "en";
  const [client, intake, program, workouts, own] = await Promise.all([
    getUserById(clientId),
    getIntake(clientId),
    activeProgram(clientId),
    listWorkouts(clientId, 20),
    listPrograms(user.role === "admin" ? null : user.id),
  ]);
  if (!client) notFound();
  const today = todayIn();
  const [nutrition, foodWeek] = await Promise.all([getNutritionPlan(clientId), listFoodLogs(clientId, shiftDay(today, -6), today)]);
  const foodAvg = dailyAverages(foodWeek);
  const checkins = await listCheckins(clientId, 2);
  const latestCheckin = checkins[0];
  const { assigned } = await searchParams;
  const sources = own.filter((p) => p.clientId === undefined || p.clientId === clientId);
  const names = await exercisesById([...new Set(workouts.flatMap((w) => w.sets.map((s) => s.exerciseId)))]);
  const flagged = intake ? HEALTH_QUESTIONS.filter((q) => intake.data.health?.[q]) : [];

  return (
    <main className="mx-auto max-w-[1180px] px-6 py-12" data-client-page>
      <Link href="/coach" className="inline-flex items-center gap-2 text-[15px] font-semibold text-mist hover:text-white">
        <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" /> {t("back")}
      </Link>
      <h1 className="athletic mt-6 text-[48px] text-white rtl:text-[36px]">{client.name}</h1>
      <p className="mt-2 flex flex-wrap gap-5 text-[15px]">
        <a href={`mailto:${client.email}`} className="inline-flex items-center gap-1.5 text-sky hover:underline">
          <Mail className="h-4 w-4" aria-hidden="true" /> {client.email}
        </a>
        {client.phone && (
          <a href={`tel:${client.phone}`} dir="ltr" className="inline-flex items-center gap-1.5 text-sky hover:underline">
            <Phone className="h-4 w-4" aria-hidden="true" /> {client.phone}
          </a>
        )}
        {client.jobTitle && <span className="text-mist">{client.jobTitle}</span>}
      </p>
      {assigned && (
        <p role="status" className="mt-4 border-s-4 border-emerald-400 bg-emerald-400/10 p-4 text-white" data-assigned>
          {t("assigned")}
        </p>
      )}

      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_1.1fr]">
        <section className="h-fit border border-white/10 bg-navy-deep p-6" data-intake-view>
          <h2 className="athletic text-[28px] text-white rtl:text-[22px]">{t("intake")}</h2>
          {!intake ? (
            <p className="mt-3 text-mist">{t("noIntakeYet")}</p>
          ) : (
            <dl className="mt-4 grid gap-3 text-[15px]">
              {flagged.length > 0 && (
                <div className="flex items-start gap-2 border-s-4 border-red-400 bg-red-500/10 p-3 text-red-200" data-health-flag>
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                  <span>
                    {t("healthWarning")} {flagged.map((q) => it(`health.${q}`)).join(" · ")}
                  </span>
                </div>
              )}
              {[
                [it("labels.goal"), `${it(`goals.${intake.data.goal}`)}${intake.data.goalDetails ? `: ${intake.data.goalDetails}` : ""}`],
                [it("labels.level"), it(`levels.${intake.data.level}`)],
                [it("labels.daysPerWeek"), `${intake.data.daysPerWeek} × ${intake.data.minutes} min`],
                [it("labels.kit"), intake.data.kit.map((k) => it(`kit.${k}`)).join(", ")],
                [it("labels.sport"), intake.data.sport],
                [t("body"), [intake.data.age && `${intake.data.age} y`, intake.data.heightCm && `${intake.data.heightCm} cm`, intake.data.weightKg && `${intake.data.weightKg} kg`].filter(Boolean).join(" · ")],
                [it("labels.injuries"), intake.data.injuries],
                [it("labels.notes"), intake.data.notes],
              ]
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <div key={k} className="grid gap-1 border-b border-white/5 pb-2">
                    <dt className="text-[12px] font-semibold uppercase tracking-[0.08em] text-ash rtl:tracking-normal">{k}</dt>
                    <dd className="whitespace-pre-line text-white">{v}</dd>
                  </div>
                ))}
              <p className="text-[12px] text-ash">{t("updated", { date: formatDay(intake.updatedAt.slice(0, 10), locale) })}</p>
            </dl>
          )}
        </section>

        <div className="grid h-fit gap-8">
          <section className="border-t-4 border-gold bg-navy-deep p-6" data-client-program>
            <h2 className="athletic text-[28px] text-white rtl:text-[22px]">{t("program")}</h2>
            {program ? (
              <p className="mt-3">
                <Link href={`/coach/programs/${program.id}`} className="text-[18px] text-gold hover:underline" data-active-program>
                  {program.name}
                </Link>
                <span className="block text-[13px] text-ash">{t("daysExercises", { days: program.days.length, n: program.days.reduce((s, d) => s + d.items.length, 0) })}</span>
              </p>
            ) : (
              <p className="mt-3 text-gold">{t("needsProgram")}</p>
            )}
            <div className="mt-5 grid gap-3">
              {sources.filter((p) => p.id !== program?.id).length > 0 && (
                <form className="flex flex-wrap gap-2" data-assign-form action={assignSelectedAction.bind(null, locale)}>
                  <input type="hidden" name="clientId" value={clientId} />
                  <select name="programId" className="min-w-0 flex-1 border-2 border-white/15 bg-navy px-3 py-2 text-white" aria-label={t("assignFrom")}>
                    {sources
                      .filter((p) => p.id !== program?.id)
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                  </select>
                  <button className="btn-solid !min-h-[42px] !text-[14px]" data-assign>
                    {t("assign")}
                  </button>
                </form>
              )}
              <form action={newProgramAction.bind(null, locale)} className="flex flex-wrap gap-2">
                <input type="hidden" name="clientId" value={clientId} />
                <select name="template" className="min-w-0 flex-1 border-2 border-white/15 bg-navy px-3 py-2 text-white" aria-label={t("startFrom")}>
                  <option value="">{t("blank")}</option>
                  {Object.entries(TEMPLATES).map(([tid, tpl]) => (
                    <option key={tid} value={tid}>
                      {tpl.name[lang]}
                    </option>
                  ))}
                </select>
                <button className="btn-line !min-h-[42px] !text-[14px]" data-new-for-client>
                  {t("newForClient")}
                </button>
              </form>
            </div>
          </section>

          <section className={`border bg-navy-deep p-6 ${latestCheckin && !latestCheckin.reply ? "border-gold" : "border-white/10"}`} data-client-checkin-summary>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="athletic text-[28px] text-white rtl:text-[22px]">{t("checkinsTitle")}</h2>
              <Link href={`/coach/clients/${clientId}/checkins`} className="btn-line !min-h-[40px] !text-[13px]" data-open-checkins>
                {t("openCheckins")}
              </Link>
            </div>
            <p className="mt-3 text-[14px] text-mist">
              {latestCheckin
                ? t("latestCheckin", { date: formatDay(latestCheckin.week, locale, { day: "numeric", month: "short" }), weight: latestCheckin.weightKg ?? "—" })
                : t("noCheckins")}
            </p>
            {latestCheckin && !latestCheckin.reply && <p className="mt-1 text-[13px] font-semibold text-gold">{t("needsReply")}</p>}
          </section>

          <section className="border border-white/10 bg-navy-deep p-6" data-client-nutrition-summary>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="athletic text-[28px] text-white rtl:text-[22px]">{t("nutritionTitle")}</h2>
              <Link href={`/coach/clients/${clientId}/nutrition`} className="btn-line !min-h-[40px] !text-[13px]" data-open-nutrition>
                {nutrition ? t("editNutrition") : t("setNutrition")}
              </Link>
            </div>
            <p className="mt-3 text-[14px] text-mist" dir="auto">
              {nutrition?.targets ? t("targetsLine", { kcal: nutrition.targets.kcal, protein: nutrition.targets.protein }) : t("noTargets")}
            </p>
            <p className="mt-1 text-[13px] text-ash">{foodAvg.days ? t("foodAverage", { days: foodAvg.days, kcal: foodAvg.avg.kcal, protein: foodAvg.avg.protein }) : t("noFoodLogs")}</p>
          </section>

          <section className="border border-white/10 bg-navy-deep p-6" data-client-workouts>
            <h2 className="athletic text-[28px] text-white rtl:text-[22px]">{t("workouts")}</h2>
            {workouts.length === 0 ? (
              <p className="mt-3 text-mist">{t("noWorkouts")}</p>
            ) : (
              <ul className="mt-4 grid gap-3">
                {workouts.map((w) => (
                  <li key={w.id} className="border-b border-white/5 pb-3">
                    <p className="text-white">
                      {w.dayName} <span className="text-[13px] text-ash">· {formatDay(w.finishedAt.slice(0, 10), locale)}</span>
                    </p>
                    <p className="mt-1 text-[13px] text-mist">
                      {[...new Set(w.sets.map((s) => s.exerciseId))]
                        .map((eid) => {
                          const sets = w.sets.filter((s) => s.exerciseId === eid);
                          return `${names.get(eid)?.name ?? eid}: ${sets.map((s) => (s.load ? `${s.load}×${s.reps}` : `${s.reps}`)).join(", ")}`;
                        })
                        .join(" | ")}
                    </p>
                    {w.notes && <p className="mt-1 text-[13px] text-ash">“{w.notes}”</p>}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
