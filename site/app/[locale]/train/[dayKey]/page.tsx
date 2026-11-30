import { notFound, redirect } from "next/navigation";
import { getMessages, setRequestLocale } from "next-intl/server";
import { WorkoutPlayer, type PlayerCopy, type PlayerItem } from "@/components/coaching/WorkoutPlayer";
import { getCurrentUser } from "@/lib/auth";
import { lastSessionSets, lastValues, suggestLoad } from "@/lib/coaching";
import { activeProgram, exercisesById, listWorkouts } from "@/lib/coaching-repo";

export const dynamic = "force-dynamic";
export const metadata = { title: "Workout | Peak Performers", robots: { index: false } };

/** One training day: every set to log, pre-filled from last time, with a rest timer. */
export default async function WorkoutPage({ params }: { params: Promise<{ locale: string; dayKey: string }> }) {
  const { locale, dayKey } = await params;
  setRequestLocale(locale);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/account?next=${encodeURIComponent(`/${locale}/train/${dayKey}`)}`);
  const program = await activeProgram(user.id);
  const day = program?.days.find((d) => d.key === dayKey);
  if (!program || !day) notFound();
  const [ex, history] = await Promise.all([exercisesById(day.items.map((i) => i.exerciseId), program.coachId), listWorkouts(user.id, 200)]);
  const m = (await getMessages()) as unknown as { train: { player: PlayerCopy } };
  const items: PlayerItem[] = day.items.map((i) => {
    const e = ex.get(i.exerciseId);
    return { ...i, name: e?.name ?? i.exerciseId, steps: e?.steps ?? [], media: e?.media, last: lastValues(history, i.exerciseId), suggest: program.progression ? (suggestLoad(i, lastSessionSets(history, i.exerciseId), e) ?? undefined) : undefined };
  });

  return (
    <main className="mx-auto max-w-[820px] px-4 py-10 md:px-6" data-workout-page>
      <WorkoutPlayer locale={locale} draftKey={`peak-workout-${program.id}-${day.key}`} dayKey={day.key} dayName={day.name} programName={program.name} items={items} copy={m.train.player} />
    </main>
  );
}
