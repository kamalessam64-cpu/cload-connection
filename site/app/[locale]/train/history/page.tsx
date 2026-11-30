import { redirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowLeft } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { getCurrentUser } from "@/lib/auth";
import { e1rm } from "@/lib/coaching";
import { exercisesById, listWorkouts } from "@/lib/coaching-repo";
import { formatDay } from "@/lib/dates";

export const dynamic = "force-dynamic";
export const metadata = { title: "Training history | Peak Performers", robots: { index: false } };

/** Every logged workout, plus each exercise's best so far. */
export default async function HistoryPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/account?next=${encodeURIComponent(`/${locale}/train/history`)}`);
  const t = await getTranslations("train");
  const workouts = await listWorkouts(user.id, 200);
  const sets = workouts.flatMap((w) => w.sets);
  const names = await exercisesById([...new Set(sets.map((s) => s.exerciseId))]);
  const bests = [...new Set(sets.map((s) => s.exerciseId))].map((id) => {
    const mine = sets.filter((s) => s.exerciseId === id);
    return {
      id,
      load: Math.max(...mine.map((s) => s.load)),
      e1rm: Math.max(...mine.map((s) => e1rm(s.load, s.reps))),
      reps: Math.max(...mine.map((s) => s.reps)),
      count: mine.length,
    };
  });

  return (
    <main className="mx-auto max-w-[980px] px-6 py-12" data-history-page>
      <Link href="/train" className="inline-flex items-center gap-2 text-[15px] font-semibold text-mist hover:text-white">
        <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" /> {t("backToTraining")}
      </Link>
      <h1 className="athletic mt-6 text-[48px] text-white rtl:text-[36px]">{t("historyTitle")}</h1>
      {workouts.length === 0 ? (
        <p className="mt-4 text-mist">{t("noHistory")}</p>
      ) : (
        <>
          <section className="mt-8">
            <h2 className="athletic text-[28px] text-white rtl:text-[22px]">{t("bests")}</h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[520px] text-[15px]" data-bests>
                <thead>
                  <tr className="border-b border-white/10 text-[12px] uppercase tracking-[0.06em] text-ash rtl:tracking-normal">
                    <th className="py-2 text-start font-semibold">{t("exercise")}</th>
                    <th className="py-2 font-semibold">{t("bestLoad")}</th>
                    <th className="py-2 font-semibold">{t("bestE1rm")}</th>
                    <th className="py-2 font-semibold">{t("bestReps")}</th>
                    <th className="py-2 font-semibold">{t("setsLogged")}</th>
                  </tr>
                </thead>
                <tbody>
                  {bests.map((b) => (
                    <tr key={b.id} className="border-b border-white/5 text-center">
                      <td className="py-2 text-start capitalize text-white">{names.get(b.id)?.name ?? b.id}</td>
                      <td className="text-mist">{b.load ? `${b.load} kg` : "—"}</td>
                      <td className="text-mist">{b.e1rm ? `${b.e1rm} kg` : "—"}</td>
                      <td className="text-mist">{b.reps}</td>
                      <td className="text-ash">{b.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-[12px] text-ash">{t("e1rmNote")}</p>
          </section>

          <section className="mt-12">
            <h2 className="athletic text-[28px] text-white rtl:text-[22px]">{t("sessions", { n: workouts.length })}</h2>
            <ul className="mt-4 grid gap-3">
              {workouts.map((w) => (
                <li key={w.id} className="border border-white/10 bg-navy-deep p-4" data-history-item>
                  <p className="text-white">
                    {w.dayName} <span className="text-[13px] text-ash">· {formatDay(w.finishedAt.slice(0, 10), locale)}</span>
                  </p>
                  <ul className="mt-2 grid gap-1 text-[14px] text-mist">
                    {[...new Set(w.sets.map((s) => s.exerciseId))].map((id) => (
                      <li key={id}>
                        <span className="capitalize">{names.get(id)?.name ?? id}</span>:{" "}
                        <span dir="ltr">
                          {w.sets
                            .filter((s) => s.exerciseId === id)
                            .map((s) => (s.load ? `${s.load}×${s.reps}` : `${s.reps}`))
                            .join(", ")}
                        </span>
                      </li>
                    ))}
                  </ul>
                  {w.notes && <p className="mt-2 text-[13px] text-ash">“{w.notes}”</p>}
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </main>
  );
}
