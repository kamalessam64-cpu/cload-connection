import { notFound } from "next/navigation";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { requireAdmin } from "@/lib/auth";
import type { Answer, ExamQuestion } from "@/lib/exam";
import { getAttemptForReview } from "@/lib/repo";
import { finishReviewAction } from "../../actions";

function shown(q: ExamQuestion, a: Answer | undefined): string {
  if (a === undefined || a === "") return "No answer (time ran out)";
  const opt = (id: string) => q.options?.find((o) => o.id === id)?.text.en ?? id;
  switch (q.type) {
    case "single":
    case "truefalse":
      return opt(String(a));
    case "multiple":
    case "ordering":
      return (Array.isArray(a) ? a : []).map(opt).join(q.type === "ordering" ? " → " : ", ");
    case "matching": {
      const map = a as Record<string, string>;
      return (q.pairs ?? []).map((p) => `${p.left.en} = ${q.pairs?.find((x) => x.id === map[p.id])?.right.en ?? "?"}`).join(" · ");
    }
    default:
      return String(a);
  }
}

export default async function ReviewAttemptPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const id = Number((await params).id);
  const a = Number.isInteger(id) ? await getAttemptForReview(id) : undefined;
  if (!a || !a.exam) notFound();
  const results = new Map(a.results.map((r) => [r.questionId, r]));

  return (
    <div className="max-w-[900px]">
      <h1 className="text-[32px]">{a.studentName}</h1>
      <p className="mb-8 mt-1 text-[14px] text-ash">{a.courseTitle} · {a.lessonTitle} · {a.studentEmail}</p>
      {a.status !== "review" && <p className="mb-6 text-gold">This attempt is already graded ({a.percent}%).</p>}
      <form action={finishReviewAction.bind(null, a.id)} className="grid gap-5" data-review-form>
        {a.exam.questions.map((q, i) => {
          const r = results.get(q.id);
          return (
            <section key={q.id} className="rounded-[20px] border border-white/10 bg-navy-deep p-5" data-review-question={q.id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <p className="text-[18px] text-white"><span className="text-gold">{i + 1}.</span> {q.text.en}</p>
                {q.type === "essay" ? <Badge tone="sky">Essay · {q.points} points</Badge> : <Badge tone={r?.status === "correct" ? "gold" : "muted"}>{r ? `${r.earned}/${r.points} auto` : q.type}</Badge>}
              </div>
              <p className="mt-3 whitespace-pre-wrap rounded-[14px] bg-navy p-4 text-mist">{shown(q, a.answers[q.id])}</p>
              {q.type === "essay" && (
                <div className="mt-4 grid gap-3">
                  {q.guidance?.en && <p className="text-[13px] text-ash">Grading notes: {q.guidance.en}</p>}
                  <label className="flex items-center gap-3 text-[14px] text-mist">
                    Points (0 to {q.points})
                    <Input type="number" name={`points_${q.id}`} min={0} max={q.points} step="0.5" defaultValue={0} className="w-28" required />
                  </label>
                </div>
              )}
            </section>
          );
        })}
        {a.status === "review" && <SubmitButton className="w-fit" data-finish-review pendingText="Saving">Save grade</SubmitButton>}
      </form>
    </div>
  );
}
