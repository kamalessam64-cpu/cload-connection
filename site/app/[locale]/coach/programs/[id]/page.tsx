import { notFound } from "next/navigation";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowLeft } from "lucide-react";
import { ProgramBuilder, type BuilderCopy } from "@/components/coaching/ProgramBuilder";
import { Link } from "@/i18n/navigation";
import { requireCoachPage } from "@/lib/coach-guard";
import { canCoach, exercisesById, getProgram } from "@/lib/coaching-repo";
import { BODY_PARTS } from "@/lib/exercises";
import { getUserById } from "@/lib/repo";
import { deleteProgramAction } from "../../actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Program | Peak Performers", robots: { index: false } };

export default async function ProgramPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const user = await requireCoachPage(locale, `/${locale}/coach/programs/${id}`);
  const program = await getProgram(Number(id));
  if (!program || (user.role !== "admin" && program.coachId !== user.id)) notFound();
  if (program.clientId && !(await canCoach(user, program.clientId))) notFound();
  const t = await getTranslations("coach");
  const m = (await getMessages()) as unknown as { coach: { builder: Omit<BuilderCopy, "parts">; library: { parts: Record<string, string> } } };
  const ex = await exercisesById([...new Set(program.days.flatMap((d) => d.items.map((i) => i.exerciseId)))]);
  const client = program.clientId ? await getUserById(program.clientId) : undefined;

  return (
    <main className="mx-auto max-w-[1180px] px-6 py-12" data-program-page>
      <Link href={client ? `/coach/clients/${client.id}` : "/coach"} className="flex w-fit items-center gap-2 text-[15px] font-semibold text-mist hover:text-white">
        <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" /> {client ? client.name : t("back")}
      </Link>
      <p className="eyebrow chev mt-6">{client ? t("programFor", { name: client.name }) : t("template")}</p>
      <div className="mt-6">
        <ProgramBuilder
          locale={locale}
          programId={program.id}
          initial={{ name: program.name, notes: program.notes, days: program.days, progression: program.progression }}
          names={Object.fromEntries([...ex].map(([k, v]) => [k, v.name]))}
          parts={BODY_PARTS}
          copy={{ ...m.coach.builder, parts: m.coach.library.parts }}
        />
      </div>
      <form action={deleteProgramAction.bind(null, locale, program.id)} className="mt-10">
        <button className="text-[14px] text-ash underline-offset-4 hover:text-red-300 hover:underline" data-delete-program>
          {t("deleteProgram")}
        </button>
      </form>
    </main>
  );
}
