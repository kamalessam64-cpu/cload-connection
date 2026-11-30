"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowDown, ArrowUp, Award, CheckCircle2, Clock, Hourglass, MinusCircle, RotateCcw, Timer, XCircle } from "lucide-react";
import { startExamAction, submitExamAction, type ExamStart, type ExamSubmitResult } from "@/app/[locale]/learn/actions";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import type { Answer, Answers, PublicExam, PublicQuestion, Reveal } from "@/lib/exam";
import { cn } from "@/lib/utils";

export type ExamCopy = Record<
  | "intro"
  | "answered"
  | "submit"
  | "submitting"
  | "passed"
  | "failed"
  | "score"
  | "retry"
  | "attemptsLeft"
  | "noAttempts"
  | "alreadyPassed"
  | "best"
  | "previous"
  | "certificateReady"
  | "viewCertificate"
  | "incomplete"
  | "startTitle"
  | "startBody"
  | "start"
  | "next"
  | "finish"
  | "questionOf"
  | "timeUp"
  | "secondsLeft"
  | "review"
  | "reviewWaiting"
  | "expired"
  | "multiHint"
  | "orderHint"
  | "matchPlaceholder"
  | "words"
  | "typeAnswer"
  | "typeNumber"
  | "correctAnswer"
  | "pending"
  | "points",
  string
>;

type Lang = "ar" | "en";
type Phase = "intro" | "running" | "submitting" | "done";

const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));
const fmt = (secs: number) => `${Math.floor(secs / 60)}:${String(Math.max(0, secs % 60)).padStart(2, "0")}`;

// ---------- countdown ----------

function Countdown({ endAt, total, onEnd, label }: { endAt: number; total: number; onEnd: () => void; label: string }) {
  const [left, setLeft] = useState(() => Math.max(0, endAt - Date.now()));
  const ended = useRef(false);
  useEffect(() => {
    ended.current = false;
    const tick = () => {
      const ms = Math.max(0, endAt - Date.now());
      setLeft(ms);
      if (ms <= 0 && !ended.current) {
        ended.current = true;
        onEnd();
      }
    };
    tick();
    const id = window.setInterval(tick, 200);
    return () => window.clearInterval(id);
  }, [endAt, onEnd]);

  const secs = Math.ceil(left / 1000);
  const frac = total > 0 ? left / (total * 1000) : 0;
  const urgent = secs <= 5;
  const r = 22;
  const c = 2 * Math.PI * r;
  return (
    <div className="flex items-center gap-3" data-timer={secs} role="timer" aria-live="off" aria-label={fill(label, { n: secs })}>
      <svg viewBox="0 0 56 56" className="h-14 w-14" aria-hidden="true">
        <circle cx="28" cy="28" r={r} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="5" />
        <circle
          cx="28"
          cy="28"
          r={r}
          fill="none"
          stroke={urgent ? "#FF2D3B" : frac < 0.35 ? "#F0B82E" : "#5CC8FF"}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - frac * c}
          transform="rotate(-90 28 28)"
          style={{ transition: "stroke-dashoffset 200ms linear, stroke 300ms" }}
        />
        <text x="28" y="33" textAnchor="middle" fontSize="14" fill="#fff" style={{ direction: "ltr" }}>{secs}</text>
      </svg>
      <span className={cn("text-[14px] tabular-nums", urgent ? "text-red-300" : "text-ash")} style={{ direction: "ltr" }}>{fmt(secs)}</span>
    </div>
  );
}

// ---------- inputs per question type ----------

function QuestionInput({ q, lang, value, onChange, copy, disabled }: { q: PublicQuestion; lang: Lang; value: Answer | undefined; onChange: (a: Answer) => void; copy: ExamCopy; disabled: boolean }) {
  const reduce = useReducedMotion();
  const box = "flex cursor-pointer items-center gap-3 rounded-[14px] border px-4 py-3 text-[16px] transition-all";

  switch (q.type) {
    case "single":
    case "truefalse":
      return (
        <div className="grid gap-2" role="radiogroup" aria-label={q.text[lang]}>
          {(q.options ?? []).map((o) => {
            const on = value === o.id;
            return (
              <label key={o.id} className={cn(box, on ? "border-gold bg-gold/10 text-white" : "border-white/10 text-mist hover:border-white/30")}>
                <input type="radio" name={`q-${q.id}`} checked={on} disabled={disabled} onChange={() => onChange(o.id)} className="accent-[#F0B82E]" />
                {o.text[lang]}
              </label>
            );
          })}
        </div>
      );
    case "multiple": {
      const list = Array.isArray(value) ? value : [];
      return (
        <div className="grid gap-2">
          <p className="text-[13px] text-ash">{copy.multiHint}</p>
          {(q.options ?? []).map((o) => {
            const on = list.includes(o.id);
            return (
              <label key={o.id} className={cn(box, on ? "border-gold bg-gold/10 text-white" : "border-white/10 text-mist hover:border-white/30")}>
                <input
                  type="checkbox"
                  checked={on}
                  disabled={disabled}
                  onChange={(e) => onChange(e.target.checked ? [...list, o.id] : list.filter((x) => x !== o.id))}
                  className="accent-[#F0B82E]"
                />
                {o.text[lang]}
              </label>
            );
          })}
        </div>
      );
    }
    case "short":
      return (
        <input
          type="text"
          dir="auto"
          data-answer-input
          value={typeof value === "string" ? value : ""}
          disabled={disabled}
          placeholder={copy.typeAnswer}
          onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-[14px] bg-navy px-4 py-3 text-[17px] text-white outline-none ring-1 ring-white/10 focus:ring-gold"
        />
      );
    case "numeric":
      return (
        <input
          type="text"
          inputMode="decimal"
          data-answer-input
          value={typeof value === "string" ? value : ""}
          disabled={disabled}
          placeholder={copy.typeNumber}
          onChange={(e) => onChange(e.target.value)}
          className="w-48 rounded-[14px] bg-navy px-4 py-3 text-[17px] text-white outline-none ring-1 ring-white/10 focus:ring-gold"
          style={{ direction: "ltr" }}
        />
      );
    case "ordering": {
      const items = q.items ?? [];
      const order = Array.isArray(value) && value.length === items.length ? value : items.map((i) => i.id);
      const move = (i: number, dir: -1 | 1) => {
        const next = [...order];
        const j = i + dir;
        if (j < 0 || j >= next.length) return;
        [next[i], next[j]] = [next[j], next[i]];
        onChange(next);
      };
      return (
        <div className="grid gap-2">
          <p className="text-[13px] text-ash">{copy.orderHint}</p>
          <ol className="grid gap-2">
            {order.map((id, i) => {
              const item = items.find((x) => x.id === id);
              return (
                <motion.li layout={!reduce} key={id} data-order-item={id} className="flex items-center gap-3 rounded-[14px] border border-white/10 bg-navy px-4 py-3">
                  <span className="w-6 text-center text-gold">{i + 1}</span>
                  <span className="flex-1 text-white">{item?.text[lang]}</span>
                  <button type="button" disabled={disabled || i === 0} aria-label="Move up" onClick={() => move(i, -1)} className="rounded-full p-1.5 text-ash hover:bg-white/10 hover:text-white disabled:opacity-30">
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button type="button" disabled={disabled || i === order.length - 1} aria-label="Move down" onClick={() => move(i, 1)} className="rounded-full p-1.5 text-ash hover:bg-white/10 hover:text-white disabled:opacity-30">
                    <ArrowDown className="h-4 w-4" />
                  </button>
                </motion.li>
              );
            })}
          </ol>
        </div>
      );
    }
    case "matching": {
      const map = value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, string>) : {};
      return (
        <div className="grid gap-3">
          {(q.lefts ?? []).map((l) => (
            <div key={l.id} className="grid items-center gap-2 sm:grid-cols-[1fr_1fr]">
              <span className="text-white">{l.text[lang]}</span>
              <select
                data-match={l.id}
                value={map[l.id] ?? ""}
                disabled={disabled}
                onChange={(e) => onChange({ ...map, [l.id]: e.target.value })}
                className="w-full rounded-[14px] bg-navy px-4 py-3 text-white outline-none ring-1 ring-white/10 focus:ring-gold"
              >
                <option value="">{copy.matchPlaceholder}</option>
                {(q.rights ?? []).map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.text[lang]}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      );
    }
    case "essay": {
      const text = typeof value === "string" ? value : "";
      const words = text.trim() ? text.trim().split(/\s+/).length : 0;
      return (
        <div className="grid gap-2">
          <textarea
            dir="auto"
            data-answer-input
            value={text}
            disabled={disabled}
            onChange={(e) => onChange(e.target.value)}
            className="min-h-[180px] w-full rounded-[14px] bg-navy px-4 py-3 text-[16px] text-white outline-none ring-1 ring-white/10 focus:ring-gold"
          />
          <span className="text-[13px] text-ash">{fill(copy.words, { n: words })}</span>
        </div>
      );
    }
  }
}

// ---------- the right answer, shown after the attempt ----------

function RevealLine({ q, lang, reveal, copy }: { q: PublicQuestion; lang: Lang; reveal?: Reveal; copy: ExamCopy }) {
  if (!reveal) return null;
  let text = "";
  if (reveal.options) text = reveal.options.map((id) => q.options?.find((o) => o.id === id)?.text[lang]).filter(Boolean).join(", ");
  else if (reveal.text) text = reveal.text;
  else if (reveal.order) text = reveal.order.map((id) => q.items?.find((o) => o.id === id)?.text[lang]).join(" → ");
  else if (reveal.pairs) text = (q.lefts ?? []).map((l) => `${l.text[lang]} = ${q.rights?.find((r) => r.id === reveal.pairs![l.id])?.text[lang]}`).join(" · ");
  return <p className="mt-3 text-[14px] text-gold">{fill(copy.correctAnswer, { a: text })}</p>;
}

// ---------- the player ----------

export function ExamPlayer({
  lessonId,
  locale,
  slug,
  lang,
  exam,
  attempts,
  passedBefore,
  pendingReview,
  certificate,
  copy,
  startAction,
  submitAction,
}: {
  /** Article exams pass their own bound server actions; course lessons use lessonId. */
  startAction?: () => Promise<ExamStart>;
  submitAction?: (answers: Answers) => Promise<ExamSubmitResult>;
  lessonId: number;
  locale: string;
  slug: string;
  lang: Lang;
  exam: PublicExam;
  attempts: { percent: number; passed: boolean }[];
  passedBefore: boolean;
  pendingReview: boolean;
  certificate?: string;
  copy: ExamCopy;
}) {
  const [phase, setPhase] = useState<Phase>("intro");
  const [answers, setAnswers] = useState<Answers>({});
  const [index, setIndex] = useState(0);
  const [qEnd, setQEnd] = useState(0);
  const [deadline, setDeadline] = useState(0);
  const [result, setResult] = useState<ExamSubmitResult | null>(null);
  const [startError, setStartError] = useState<string | null>(null);
  const [, start] = useTransition();
  const answersRef = useRef<Answers>({});
  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  const total = exam.questions.length;
  const minutes = Math.ceil(exam.questions.reduce((s, q) => s + q.seconds, 0) / 60);
  const left = exam.maxAttempts === null ? null : Math.max(0, exam.maxAttempts - attempts.length);
  const best = attempts.reduce((m, a) => Math.max(m, a.percent), 0);
  const graded = result && result.ok ? result : null;
  const cert = (graded?.certificate ?? certificate) || undefined;
  const q = exam.questions[index];

  const openQuestion = useCallback(
    (i: number, serverDeadline: number) => {
      setIndex(i);
      // a question never runs past the server's overall deadline
      setQEnd(Math.min(Date.now() + exam.questions[i].seconds * 1000, serverDeadline));
    },
    [exam.questions],
  );

  const submit = useCallback(() => {
    setPhase("submitting");
    start(async () => {
      const r = submitAction ? await submitAction(answersRef.current) : await submitExamAction(lessonId, locale, slug, answersRef.current);
      setResult(r);
      setPhase("done");
    });
  }, [lessonId, locale, slug, submitAction]);

  const advance = useCallback(() => {
    if (index + 1 < total) openQuestion(index + 1, deadline);
    else submit();
  }, [index, total, deadline, openQuestion, submit]);

  if (passedBefore && !graded) {
    return (
      <div data-exam-done className="grid gap-4 rounded-[20px] border border-gold/50 bg-gold/10 p-6">
        <p className="flex items-center gap-3 text-[18px] text-white">
          <CheckCircle2 className="h-6 w-6 text-gold" aria-hidden="true" />
          {fill(copy.alreadyPassed, { best })}
        </p>
        {cert && <CertificateLink code={cert} copy={copy} />}
      </div>
    );
  }
  if (pendingReview && !graded) {
    return (
      <p data-exam-review className="flex gap-3 rounded-[20px] border border-sky/40 bg-sky/10 p-6 text-white">
        <Hourglass className="h-6 w-6 shrink-0 text-sky" aria-hidden="true" />
        {copy.reviewWaiting}
      </p>
    );
  }
  if (left === 0 && !graded) {
    return <p data-exam-locked className="rounded-[20px] border border-white/15 bg-navy-deep p-6 text-mist">{fill(copy.noAttempts, { best })}</p>;
  }

  // ---- intro ----
  if (phase === "intro") {
    return (
      <div data-exam className="grid gap-5 rounded-[24px] border border-white/10 bg-navy-deep p-7">
        <h3 className="flex items-center gap-3 text-[24px] text-white">
          <Timer className="h-6 w-6 text-gold" aria-hidden="true" />
          {copy.startTitle}
        </h3>
        <p className="max-w-[620px] text-mist">
          {fill(copy.startBody, { n: total, min: minutes, pass: exam.passMark })}
          {left !== null && ` ${fill(copy.attemptsLeft, { n: left })}`}
        </p>
        {attempts.length > 0 && <p className="text-[13px] text-ash">{fill(copy.previous, { list: attempts.map((a) => `${a.percent}%`).join(", ") })}</p>}
        <Button
          data-exam-start
          className="w-fit"
          onClick={() =>
            start(async () => {
              const r = startAction ? await startAction() : await startExamAction(lessonId);
              if (!r.ok) {
                setStartError(r.error === "review" ? copy.reviewWaiting : r.error === "limit" ? fill(copy.noAttempts, { best }) : copy.expired);
                return;
              }
              // translate the server deadline into this device's clock
              const serverDeadline = Date.now() + (r.deadline - r.now);
              setDeadline(serverDeadline);
              setAnswers({});
              setResult(null);
              openQuestion(0, serverDeadline);
              setPhase("running");
            })
          }
        >
          {copy.start}
        </Button>
        {startError && <p role="alert" className="text-[14px] text-red-300">{startError}</p>}
      </div>
    );
  }

  // ---- one question at a time ----
  if (phase === "running" && q) {
    return (
      <div data-exam data-exam-running className="grid gap-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="grid gap-2">
            <p className="text-[14px] text-ash">{fill(copy.questionOf, { n: index + 1, total })}</p>
            <div className="flex gap-1.5" aria-hidden="true">
              {exam.questions.map((x, i) => (
                <span key={x.id} className={cn("h-1.5 w-8 rounded-full transition-colors", i < index ? "bg-gold" : i === index ? "bg-sky" : "bg-white/15")} />
              ))}
            </div>
          </div>
          <Countdown endAt={qEnd} total={q.seconds} onEnd={advance} label={copy.secondsLeft} />
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={q.id}
            initial={{ opacity: 0, x: lang === "ar" ? -24 : 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: lang === "ar" ? 24 : -24 }}
            transition={{ duration: 0.25 }}
            data-exam-question={q.id}
            data-question-type={q.type}
            className="rounded-[20px] border border-white/10 bg-navy-deep p-6"
          >
            <p className="mb-1 text-[13px] text-ash">{fill(copy.points, { n: q.points })}</p>
            <p className="mb-5 text-[20px] leading-snug text-white">{q.text[lang]}</p>
            <QuestionInput q={q} lang={lang} value={answers[q.id]} copy={copy} disabled={false} onChange={(a) => setAnswers((cur) => ({ ...cur, [q.id]: a }))} />
          </motion.div>
        </AnimatePresence>

        <Button data-exam-next className="w-fit" onClick={advance}>
          {index + 1 < total ? copy.next : copy.finish}
        </Button>
      </div>
    );
  }

  if (phase === "submitting") {
    return (
      <p className="flex items-center gap-3 text-mist" data-exam-submitting>
        <Clock className="h-5 w-5 animate-spin text-gold" aria-hidden="true" />
        {copy.submitting}
      </p>
    );
  }

  // ---- results ----
  if (result && !result.ok) {
    return (
      <div className="grid gap-4 rounded-[20px] border border-white/15 bg-navy-deep p-6" data-exam-error={result.error}>
        <p className="text-white">{result.error === "expired" ? copy.expired : result.error === "review" ? copy.reviewWaiting : copy.incomplete}</p>
      </div>
    );
  }
  if (!graded) return null;

  return (
    <div className="grid gap-6">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} data-exam-result={graded.needsReview ? "review" : graded.passed ? "passed" : "failed"} className="flex flex-wrap items-center gap-6 rounded-[24px] border border-white/10 bg-navy-deep p-6">
        <ScoreRing percent={graded.percent} passed={graded.passed} />
        <div className="grid flex-1 gap-3">
          <p className="text-[24px] text-white">{graded.needsReview ? copy.review : graded.passed ? copy.passed : copy.failed}</p>
          <p className="text-mist">{fill(copy.score, { score: graded.score, total: graded.total, pass: exam.passMark })}</p>
          {cert && <CertificateLink code={cert} copy={copy} />}
          {!graded.passed && !graded.needsReview && graded.attemptsLeft !== 0 && (
            <Button
              variant="outline"
              className="w-fit"
              data-retry
              onClick={() => {
                setResult(null);
                setAnswers({});
                setPhase("intro");
              }}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" /> {copy.retry}
            </Button>
          )}
        </div>
      </motion.div>

      <ol className="grid gap-3">
        {exam.questions.map((x, i) => {
          const mark = graded.results.find((r) => r.questionId === x.id);
          const Icon = mark?.status === "correct" ? CheckCircle2 : mark?.status === "partial" ? MinusCircle : mark?.status === "pending" ? Hourglass : XCircle;
          return (
            <li key={x.id} data-result-question={x.id} data-status={mark?.status} className="rounded-[16px] border border-white/10 bg-navy-deep p-4">
              <p className="flex gap-3 text-white">
                <span className="text-gold">{i + 1}.</span>
                <span className="flex-1">{x.text[lang]}</span>
                <Icon className={cn("h-5 w-5 shrink-0", mark?.status === "correct" ? "text-gold" : mark?.status === "pending" ? "text-sky" : mark?.status === "partial" ? "text-gold-bright" : "text-red-300")} aria-label={mark?.status} />
                <span className="text-[13px] text-ash" style={{ direction: "ltr" }}>{mark ? `${mark.earned}/${mark.points}` : ""}</span>
              </p>
              {mark?.status === "pending" && <p className="mt-2 text-[13px] text-sky">{copy.pending}</p>}
              <RevealLine q={x} lang={lang} reveal={graded.reveal?.[x.id]} copy={copy} />
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function ScoreRing({ percent, passed }: { percent: number; passed: boolean }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 120 120" className="h-32 w-32" aria-hidden="true">
      <circle cx="60" cy="60" r={r} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="10" />
      <motion.circle
        cx="60"
        cy="60"
        r={r}
        fill="none"
        stroke={passed ? "#F0B82E" : "#5CC8FF"}
        strokeWidth="10"
        strokeLinecap="round"
        strokeDasharray={c}
        initial={{ strokeDashoffset: c }}
        animate={{ strokeDashoffset: c - (percent / 100) * c }}
        transition={{ duration: 1.1, ease: "easeOut" }}
        transform="rotate(-90 60 60)"
      />
      <text x="60" y="68" textAnchor="middle" fontSize="26" fill="#fff" style={{ direction: "ltr" }}>{percent}%</text>
    </svg>
  );
}

function CertificateLink({ code, copy }: { code: string; copy: ExamCopy }) {
  return (
    <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 18 }} className="flex flex-wrap items-center gap-3 rounded-[16px] bg-gold/10 p-4">
      <Award className="h-6 w-6 text-gold" aria-hidden="true" />
      <span className="flex-1 text-white">{copy.certificateReady}</span>
      <Link href={`/certificates/${code}`} data-certificate-link className="rounded-full bg-gold px-5 py-2 text-[14px] font-semibold text-navy hover:bg-gold-bright">
        {copy.viewCertificate}
      </Link>
    </motion.div>
  );
}
