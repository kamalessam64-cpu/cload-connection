"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { DEFAULT_SECONDS, MAX_SECONDS, MIN_SECONDS, secondsFor, type Exam, type ExamQuestion, type QuestionType } from "@/lib/exam";

type DOpt = { id: string; en: string; ar: string };
type DPair = { id: string; leftEn: string; leftAr: string; rightEn: string; rightAr: string };
type DQ = {
  id: string;
  type: QuestionType;
  en: string;
  ar: string;
  points: number;
  seconds: number;
  options: DOpt[];
  correct: string[];
  accepted: string;
  answer: string;
  tolerance: string;
  pairs: DPair[];
  guidanceEn: string;
  guidanceAr: string;
};
type Draft = { passMark: number; maxAttempts: number; questions: DQ[] };

const TYPE_LABELS: Record<QuestionType, string> = {
  single: "Multiple choice (one answer)",
  multiple: "Multiple choice (several answers)",
  truefalse: "True / False",
  short: "Short answer (typed)",
  numeric: "Number",
  ordering: "Put in order",
  matching: "Match pairs",
  essay: "Essay (you grade it)",
};

let seq = 0;
const uid = (p: string) => `${p}${Date.now().toString(36)}${(seq++).toString(36)}`;
const opt = (): DOpt => ({ id: uid("o"), en: "", ar: "" });
const pair = (): DPair => ({ id: uid("p"), leftEn: "", leftAr: "", rightEn: "", rightAr: "" });

function blank(type: QuestionType = "single"): DQ {
  const options = [opt(), opt()];
  return {
    id: uid("q"),
    type,
    en: "",
    ar: "",
    points: 1,
    seconds: DEFAULT_SECONDS[type],
    options,
    correct: type === "truefalse" ? ["true"] : type === "single" ? [options[0].id] : [],
    accepted: "",
    answer: "",
    tolerance: "0",
    pairs: [pair(), pair()],
    guidanceEn: "",
    guidanceAr: "",
  };
}

function fromQuestion(q: ExamQuestion): DQ {
  const b = blank(q.type);
  return {
    ...b,
    id: q.id,
    type: q.type,
    en: q.text.en,
    ar: q.text.ar,
    points: q.points,
    seconds: secondsFor(q),
    options: q.options && q.type !== "truefalse" ? q.options.map((o) => ({ id: o.id, en: o.text.en, ar: o.text.ar })) : b.options,
    correct: q.correct ?? b.correct,
    accepted: (q.accepted ?? []).join("\n"),
    answer: q.answer !== undefined ? String(q.answer) : "",
    tolerance: String(q.tolerance ?? 0),
    pairs: q.pairs ? q.pairs.map((p) => ({ id: p.id, leftEn: p.left.en, leftAr: p.left.ar, rightEn: p.right.en, rightAr: p.right.ar })) : b.pairs,
    guidanceEn: q.guidance?.en ?? "",
    guidanceAr: q.guidance?.ar ?? "",
  };
}

function ready(q: DQ): boolean {
  if (!q.en.trim()) return false;
  const filled = q.options.filter((o) => o.en.trim());
  switch (q.type) {
    case "single":
      return filled.length >= 2 && q.correct.length === 1 && filled.some((o) => o.id === q.correct[0]);
    case "multiple":
      return filled.length >= 2 && q.correct.some((c) => filled.some((o) => o.id === c));
    case "truefalse":
      return q.correct[0] === "true" || q.correct[0] === "false";
    case "short":
      return q.accepted.split("\n").some((x) => x.trim());
    case "numeric":
      return q.answer.trim() !== "" && !Number.isNaN(Number(q.answer.replace(",", ".")));
    case "ordering":
      return filled.length >= 2;
    case "matching":
      return q.pairs.filter((p) => p.leftEn.trim() && p.rightEn.trim()).length >= 2;
    case "essay":
      return true;
  }
}

function toJson(q: DQ) {
  const base = { id: q.id, type: q.type, text: { en: q.en, ar: q.ar }, points: q.points, seconds: q.seconds };
  const options = q.options.map((o) => ({ id: o.id, text: { en: o.en, ar: o.ar } }));
  switch (q.type) {
    case "single":
    case "multiple":
      return { ...base, options, correct: q.correct };
    case "truefalse":
      return { ...base, correct: q.correct };
    case "short":
      return { ...base, accepted: q.accepted.split("\n").map((x) => x.trim()).filter(Boolean) };
    case "numeric":
      return { ...base, answer: q.answer.replace(",", "."), tolerance: q.tolerance.replace(",", ".") };
    case "ordering":
      return { ...base, options };
    case "matching":
      return { ...base, pairs: q.pairs.map((p) => ({ id: p.id, left: { en: p.leftEn, ar: p.leftAr }, right: { en: p.rightEn, ar: p.rightAr } })) };
    case "essay":
      return { ...base, guidance: { en: q.guidanceEn, ar: q.guidanceAr } };
  }
}

const smallBtn = "text-ash hover:text-white disabled:opacity-30";

/**
 * Builds the exam visually. Inside a course lesson form it keeps a JSON copy in a hidden input named examJson;
 * with onChange (article exams) it reports the JSON instead. noEssay hides essay questions, which need a person to grade.
 */
export function ExamEditor({ exam, onChange, noEssay = false }: { exam?: Exam; onChange?: (json: string) => void; noEssay?: boolean }) {
  const [d, setD] = useState<Draft>(() =>
    exam ? { passMark: exam.passMark, maxAttempts: exam.maxAttempts ?? 0, questions: exam.questions.map(fromQuestion) } : { passMark: 70, maxAttempts: 0, questions: [blank()] },
  );

  const json = useMemo(() => JSON.stringify({ passMark: d.passMark, maxAttempts: d.maxAttempts, questions: d.questions.map(toJson) }), [d]);
  const readyCount = d.questions.filter(ready).length;
  // report only real edits; the callback is kept in a ref so a new function each render does not re-fire it
  const last = useRef(json);
  const report = useRef(onChange);
  useEffect(() => {
    report.current = onChange;
  });
  useEffect(() => {
    if (report.current && json !== last.current) {
      last.current = json;
      report.current(json);
    }
  }, [json]);

  const setQ = (qi: number, patch: Partial<DQ>) => setD((cur) => ({ ...cur, questions: cur.questions.map((q, i) => (i === qi ? { ...q, ...patch } : q)) }));
  const moveOpt = (qi: number, oi: number, dir: -1 | 1) => {
    const q = d.questions[qi];
    const next = [...q.options];
    const j = oi + dir;
    if (j < 0 || j >= next.length) return;
    [next[oi], next[j]] = [next[j], next[oi]];
    setQ(qi, { options: next });
  };

  return (
    <div className="grid gap-5 rounded-[16px] border border-gold/30 p-4" data-exam-editor>
      {!onChange && <input type="hidden" name="examJson" value={json} />}
      <div className="flex flex-wrap gap-4">
        <Label className="w-40">Pass mark (%)
          <Input type="number" min={1} max={100} value={d.passMark} onChange={(e) => setD({ ...d, passMark: Number(e.target.value) })} name="passMark" />
        </Label>
        <Label className="w-52">Attempts allowed (0 = unlimited)
          <Input type="number" min={0} max={20} value={d.maxAttempts} onChange={(e) => setD({ ...d, maxAttempts: Number(e.target.value) })} name="maxAttempts" />
        </Label>
        <p className="self-end pb-3 text-[13px] text-ash" data-total-time>
          Total time {Math.ceil(d.questions.reduce((t, q) => t + q.seconds, 0) / 60)} min. {readyCount} of {d.questions.length} questions ready. Unfinished questions are left out when you save.
        </p>
      </div>

      {d.questions.map((q, qi) => (
        <fieldset key={q.id} className="grid gap-3 rounded-[14px] bg-navy p-4" data-question={qi}>
          <legend className="sr-only">Question {qi + 1}</legend>
          <div className="flex flex-wrap items-end gap-3">
            <span className="pb-3 text-[14px] font-semibold text-gold">Question {qi + 1}</span>
            <Label className="min-w-[230px] flex-1">Type
              <Select
                value={q.type}
                data-q-type
                onChange={(e) => {
                  const type = e.target.value as QuestionType;
                  const correct = type === "truefalse" ? ["true"] : type === "single" ? q.correct.slice(0, 1).concat(q.correct.length ? [] : [q.options[0].id]) : q.correct.filter((c) => c !== "true" && c !== "false");
                  // keep a custom time, but follow the new type's suggestion if the old one was untouched
                  const seconds = q.seconds === DEFAULT_SECONDS[q.type] ? DEFAULT_SECONDS[type] : q.seconds;
                  setQ(qi, { type, correct, seconds });
                }}
              >
                {(Object.keys(TYPE_LABELS) as QuestionType[]).filter((t) => !(noEssay && t === "essay")).map((t) => (
                  <option key={t} value={t}>{TYPE_LABELS[t]}</option>
                ))}
              </Select>
            </Label>
            <Label className="w-36">Time (seconds)
              <Input
                type="number"
                min={MIN_SECONDS}
                max={MAX_SECONDS}
                value={q.seconds}
                data-seconds
                onChange={(e) => setQ(qi, { seconds: Number(e.target.value) || DEFAULT_SECONDS[q.type] })}
              />
            </Label>
            <Label className="w-28">Points
              <Input type="number" min={1} max={100} value={q.points} data-points onChange={(e) => setQ(qi, { points: Number(e.target.value) || 1 })} />
            </Label>
            {d.questions.length > 1 && (
              <button type="button" aria-label={`Remove question ${qi + 1}`} onClick={() => setD({ ...d, questions: d.questions.filter((_, i) => i !== qi) })} className="pb-3 text-ash hover:text-red-300">
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <Input placeholder="Question (English)" value={q.en} onChange={(e) => setQ(qi, { en: e.target.value })} data-q-en />
            <Input placeholder="السؤال (عربي)" dir="rtl" value={q.ar} onChange={(e) => setQ(qi, { ar: e.target.value })} />
          </div>

          {(q.type === "single" || q.type === "multiple" || q.type === "ordering") && (
            <div className="grid gap-2">
              {q.type === "ordering" && <p className="text-[13px] text-ash">Enter the items in the correct order. Students see them shuffled.</p>}
              {q.options.map((o, oi) => (
                <div key={o.id} className="grid items-center gap-2 md:grid-cols-[auto_1fr_1fr_auto]">
                  {q.type === "ordering" ? (
                    <span className="flex items-center gap-1">
                      <span className="w-5 text-center text-[13px] text-gold">{oi + 1}</span>
                      <button type="button" aria-label="Move up" className={smallBtn} disabled={oi === 0} onClick={() => moveOpt(qi, oi, -1)}><ArrowUp className="h-4 w-4" /></button>
                      <button type="button" aria-label="Move down" className={smallBtn} disabled={oi === q.options.length - 1} onClick={() => moveOpt(qi, oi, 1)}><ArrowDown className="h-4 w-4" /></button>
                    </span>
                  ) : (
                    <label className="flex items-center gap-2 text-[13px] text-mist">
                      <input
                        type={q.type === "single" ? "radio" : "checkbox"}
                        name={`correct-${q.id}`}
                        checked={q.correct.includes(o.id)}
                        data-correct={oi}
                        onChange={(e) =>
                          setQ(qi, {
                            correct: q.type === "single" ? [o.id] : e.target.checked ? [...q.correct, o.id] : q.correct.filter((c) => c !== o.id),
                          })
                        }
                      />
                      Correct
                    </label>
                  )}
                  <Input placeholder={`Option ${oi + 1} (English)`} value={o.en} data-opt-en={oi} onChange={(e) => setQ(qi, { options: q.options.map((x) => (x.id === o.id ? { ...x, en: e.target.value } : x)) })} />
                  <Input placeholder={`الخيار ${oi + 1} (عربي)`} dir="rtl" value={o.ar} onChange={(e) => setQ(qi, { options: q.options.map((x) => (x.id === o.id ? { ...x, ar: e.target.value } : x)) })} />
                  {q.options.length > 2 ? (
                    <button type="button" aria-label="Remove option" className={smallBtn} onClick={() => setQ(qi, { options: q.options.filter((x) => x.id !== o.id), correct: q.correct.filter((c) => c !== o.id) })}>
                      <Trash2 className="h-4 w-4" />
                    </button>
                  ) : (
                    <span />
                  )}
                </div>
              ))}
              {q.options.length < 8 && (
                <button type="button" data-add-option onClick={() => setQ(qi, { options: [...q.options, opt()] })} className="w-fit text-[13px] font-semibold text-sky hover:underline">
                  + Add {q.type === "ordering" ? "item" : "option"}
                </button>
              )}
            </div>
          )}

          {q.type === "truefalse" && (
            <div className="flex gap-6 text-[14px] text-mist" role="radiogroup" aria-label="Correct answer">
              {(["true", "false"] as const).map((v) => (
                <label key={v} className="flex items-center gap-2">
                  <input type="radio" name={`tf-${q.id}`} checked={q.correct[0] === v} data-tf={v} onChange={() => setQ(qi, { correct: [v] })} />
                  {v === "true" ? "True is correct" : "False is correct"}
                </label>
              ))}
            </div>
          )}

          {q.type === "short" && (
            <Label>Accepted answers, one per line. Capitals, spacing, punctuation and Arabic spelling variants are ignored.
              <Textarea value={q.accepted} data-accepted onChange={(e) => setQ(qi, { accepted: e.target.value })} className="min-h-[90px]" />
            </Label>
          )}

          {q.type === "numeric" && (
            <div className="flex flex-wrap gap-4">
              <Label className="w-44">Correct number<Input inputMode="decimal" value={q.answer} data-answer onChange={(e) => setQ(qi, { answer: e.target.value })} /></Label>
              <Label className="w-44">Allowed difference (±)<Input inputMode="decimal" value={q.tolerance} data-tolerance onChange={(e) => setQ(qi, { tolerance: e.target.value })} /></Label>
            </div>
          )}

          {q.type === "matching" && (
            <div className="grid gap-2">
              <p className="text-[13px] text-ash">Each left item matches the right item on the same row. Students see the right side shuffled.</p>
              {q.pairs.map((p, pi) => (
                <div key={p.id} className="grid items-center gap-2 md:grid-cols-[1fr_1fr_1fr_1fr_auto]">
                  <Input placeholder={`Left ${pi + 1} (English)`} value={p.leftEn} data-left-en={pi} onChange={(e) => setQ(qi, { pairs: q.pairs.map((x) => (x.id === p.id ? { ...x, leftEn: e.target.value } : x)) })} />
                  <Input placeholder="يسار (عربي)" dir="rtl" value={p.leftAr} onChange={(e) => setQ(qi, { pairs: q.pairs.map((x) => (x.id === p.id ? { ...x, leftAr: e.target.value } : x)) })} />
                  <Input placeholder={`Right ${pi + 1} (English)`} value={p.rightEn} data-right-en={pi} onChange={(e) => setQ(qi, { pairs: q.pairs.map((x) => (x.id === p.id ? { ...x, rightEn: e.target.value } : x)) })} />
                  <Input placeholder="يمين (عربي)" dir="rtl" value={p.rightAr} onChange={(e) => setQ(qi, { pairs: q.pairs.map((x) => (x.id === p.id ? { ...x, rightAr: e.target.value } : x)) })} />
                  {q.pairs.length > 2 ? (
                    <button type="button" aria-label="Remove pair" className={smallBtn} onClick={() => setQ(qi, { pairs: q.pairs.filter((x) => x.id !== p.id) })}>
                      <Trash2 className="h-4 w-4" />
                    </button>
                  ) : (
                    <span />
                  )}
                </div>
              ))}
              {q.pairs.length < 10 && (
                <button type="button" data-add-pair onClick={() => setQ(qi, { pairs: [...q.pairs, pair()] })} className="w-fit text-[13px] font-semibold text-sky hover:underline">
                  + Add pair
                </button>
              )}
            </div>
          )}

          {q.type === "essay" && (
            <div className="grid gap-3 md:grid-cols-2">
              <Label>Grading notes for you (English, students never see this)
                <Textarea value={q.guidanceEn} data-guidance onChange={(e) => setQ(qi, { guidanceEn: e.target.value })} className="min-h-[80px]" />
              </Label>
              <Label>ملاحظات التصحيح (عربي)
                <Textarea value={q.guidanceAr} dir="rtl" onChange={(e) => setQ(qi, { guidanceAr: e.target.value })} className="min-h-[80px]" />
              </Label>
            </div>
          )}

          {!ready(q) && <p className="text-[12px] text-ash">Not finished yet.</p>}
        </fieldset>
      ))}

      <button type="button" onClick={() => setD({ ...d, questions: [...d.questions, blank()] })} className="inline-flex w-fit items-center gap-2 text-[14px] font-semibold text-gold hover:text-gold-bright" data-add-question>
        <Plus className="h-4 w-4" /> Add question
      </button>
    </div>
  );
}
