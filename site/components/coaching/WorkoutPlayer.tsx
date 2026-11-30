"use client";

import { startTransition, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowLeft, Check, Timer, Trophy } from "lucide-react";
import { finishWorkoutAction, type FinishResult } from "@/app/[locale]/train/actions";
import { Link } from "@/i18n/navigation";
import type { LoadSuggestion, ProgramItem } from "@/lib/coaching";
import { cn } from "@/lib/utils";
import { VideoPlayer } from "@/components/VideoPlayer";

export type PlayerItem = ProgramItem & { name: string; steps: string[]; media?: string; last: { reps: number; load: number }[]; suggest?: LoadSuggestion };

export type PlayerCopy = Record<
  | "back" | "set" | "reps" | "load" | "rir" | "last" | "target" | "rest" | "restLeft" | "skipRest" | "tempo" | "superset" | "howTo" | "watch"
  | "notes" | "notesPlaceholder" | "finish" | "finishing" | "resume" | "discard" | "progress" | "doneTitle" | "doneBody" | "records" | "noRecords"
  | "recordLoad" | "recordE1rm" | "recordReps" | "backToProgram" | "markDone" | "suggestUp" | "suggestSame" | "suggestDown",
  string
> & { errors: Record<"signin" | "program" | "empty", string> };

type Row = { reps: string; load: string; rir: string; done: boolean };
type Rows = Record<string, Row[]>;

const fill = (s: string, vars: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ""));
const num = (v: string) => (v.trim() === "" ? "" : v.replace(",", "."));

function freshRows(items: PlayerItem[]): Rows {
  return Object.fromEntries(
    items.map((it) => [
      it.key,
      Array.from({ length: it.sets }, (_, i) => {
        const prev = it.last[i] ?? it.last[it.last.length - 1];
        const target = String(parseInt(it.reps, 10) || "");
        return { reps: prev ? String(prev.reps) : target, load: it.suggest ? String(it.suggest.load) : prev?.load ? String(prev.load) : it.load.replace(/[^\d.]/g, ""), rir: it.rir === null ? "" : String(it.rir), done: false };
      }),
    ]),
  );
}

const noop = () => () => {};
/** Keeps ranges like 6-8 and 3-1-1 in reading order inside Arabic text. */
const ltr = (v: string) => `⁦${v}⁩`;
const clock = () => Date.now();
const isoNow = () => new Date().toISOString();

/** Logs a workout set by set on the phone, keeps a draft on the device, and shows new records at the end. */
export function WorkoutPlayer({ locale, draftKey, dayKey, dayName, programName, items, copy }: { locale: string; draftKey: string; dayKey: string; dayName: string; programName: string; items: PlayerItem[]; copy: PlayerCopy }) {
  const [rows, setRows] = useState<Rows>(() => freshRows(items));
  const [notes, setNotes] = useState("");
  const [touched, setTouched] = useState(false);
  const [restEnd, setRestEnd] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [result, setResult] = useState<FinishResult | null>(null);
  const [pending, setPending] = useState(false);
  const started = useRef<string>("");
  const draft = useSyncExternalStore(
    noop,
    () => {
      try {
        return localStorage.getItem(draftKey);
      } catch {
        return null;
      }
    },
    () => null,
  );

  useEffect(() => {
    if (restEnd === null) return;
    const id = setInterval(() => {
      const t = clock();
      setNow(t);
      if (t >= restEnd) {
        setRestEnd(null);
        navigator.vibrate?.(300);
      }
    }, 250);
    return () => clearInterval(id);
  }, [restEnd]);

  const save = (next: Rows, n = notes) => {
    try {
      localStorage.setItem(draftKey, JSON.stringify({ rows: next, notes: n, started: started.current }));
    } catch {}
  };
  const update = (key: string, i: number, patch: Partial<Row>) => {
    if (!started.current) started.current = isoNow();
    const next = { ...rows, [key]: rows[key].map((r, j) => (j === i ? { ...r, ...patch } : r)) };
    setRows(next);
    setTouched(true);
    save(next);
  };
  const toggle = (it: PlayerItem, i: number) => {
    const done = !rows[it.key][i].done;
    update(it.key, i, { done });
    if (done && it.rest > 0) {
      const t = clock();
      setNow(t);
      setRestEnd(t + it.rest * 1000);
    }
  };
  const clearDraft = () => {
    try {
      localStorage.removeItem(draftKey);
    } catch {}
  };

  const total = Object.values(rows).reduce((s, r) => s + r.length, 0);
  const doneCount = Object.values(rows).reduce((s, r) => s + r.filter((x) => x.done).length, 0);
  const left = restEnd ? Math.max(0, Math.ceil((restEnd - now) / 1000)) : 0;
  const nameOf = (id: string) => items.find((i) => i.exerciseId === id)?.name ?? id;

  function finish() {
    const sets = items.flatMap((it) => rows[it.key].map((r, i) => ({ itemKey: it.key, set: i + 1, reps: Number(r.reps), load: Number(num(r.load) || 0), rir: r.rir === "" ? null : Number(r.rir), done: r.done })));
    setPending(true);
    startTransition(async () => {
      const res = await finishWorkoutAction(locale, dayKey, JSON.stringify(sets), notes, started.current || isoNow());
      setPending(false);
      setResult(res);
      if (res.ok) {
        clearDraft();
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });
  }

  if (result?.ok) {
    return (
      <section className="border-t-4 border-gold bg-navy-deep p-6 md:p-10" data-workout-done>
        <Trophy className="h-12 w-12 text-gold" aria-hidden="true" />
        <h1 className="athletic mt-4 text-[44px] text-white rtl:text-[34px]">{copy.doneTitle}</h1>
        <p className="mt-2 text-mist">{fill(copy.doneBody, { n: result.sets })}</p>
        <h2 className="athletic mt-8 text-[26px] text-white rtl:text-[22px]">{copy.records}</h2>
        {result.records.length === 0 ? (
          <p className="mt-2 text-mist">{copy.noRecords}</p>
        ) : (
          <ul className="mt-3 grid gap-2" data-records>
            {result.records.map((r) => (
              <li key={r.exerciseId + r.kind} className="flex items-center gap-3 border-s-4 border-gold bg-gold/10 p-3 text-white">
                <Trophy className="h-5 w-5 shrink-0 text-gold" aria-hidden="true" />
                <span>
                  <span className="capitalize">{nameOf(r.exerciseId)}</span>:{" "}
                  {fill(r.kind === "load" ? copy.recordLoad : r.kind === "e1rm" ? copy.recordE1rm : copy.recordReps, { value: r.value, previous: r.previous })}
                </span>
              </li>
            ))}
          </ul>
        )}
        <Link href="/train" className="btn-solid mt-8">
          {copy.backToProgram}
        </Link>
      </section>
    );
  }

  return (
    <div data-player>
      <Link href="/train" className="flex w-fit items-center gap-2 text-[15px] font-semibold text-mist hover:text-white">
        <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" /> {copy.back}
      </Link>
      <p className="eyebrow chev mt-6">{programName}</p>
      <h1 className="athletic mt-2 text-[44px] text-white rtl:text-[34px]">{dayName}</h1>

      {draft && !touched && (
        <div className="mt-6 flex flex-wrap items-center gap-3 border-s-4 border-sky bg-sky/10 p-4" data-draft>
          <button
            type="button"
            className="btn-solid !min-h-[40px] !text-[14px]"
            onClick={() => {
              try {
                const d = JSON.parse(draft) as { rows: Rows; notes: string; started: string };
                if (d.rows && items.every((it) => d.rows[it.key]?.length === it.sets)) setRows(d.rows);
                setNotes(d.notes ?? "");
                started.current = d.started ?? "";
              } catch {}
              setTouched(true);
            }}
          >
            {copy.resume}
          </button>
          <button
            type="button"
            className="text-[14px] text-ash hover:text-white"
            onClick={() => {
              clearDraft();
              setTouched(true);
            }}
          >
            {copy.discard}
          </button>
        </div>
      )}

      <ol className="mt-8 grid gap-6">
        {items.map((it, ii) => (
          <li key={it.key} className={cn("border border-white/10 bg-navy-deep", it.group && "border-s-4 border-s-sky")} data-player-item={it.exerciseId}>
            <div className="p-4 md:p-5">
              <div className="flex items-start gap-3">
                <span className="athletic text-[22px] text-gold">{it.group || ii + 1}</span>
                <div className="flex-1">
                  <h2 className="text-[19px] font-semibold capitalize text-white">{it.name}</h2>
                  <p className="mt-0.5 text-[13px] text-ash">
                    {[`${copy.target}: ${ltr(`${it.sets} × ${it.reps}`)}`, it.load && `${copy.load}: ${ltr(it.load)}`, it.rir !== null && `${copy.rir} ${it.rir}`, it.tempo && `${copy.tempo} ${ltr(it.tempo)}`, it.rest && `${copy.rest} ${ltr(`${it.rest}s`)}`, it.group && fill(copy.superset, { group: it.group })].filter(Boolean).join(" · ")}
                  </p>
                  {it.notes && <p className="mt-1 text-[14px] text-sky">{it.notes}</p>}
                  {it.suggest && (
                    <p className={cn("mt-1.5 inline-block px-2 py-0.5 text-[13px] font-semibold", it.suggest.reason === "up" ? "bg-emerald-500/15 text-emerald-300" : it.suggest.reason === "down" ? "bg-gold/15 text-gold" : "bg-white/10 text-mist")} data-suggest={it.suggest.reason}>
                      {fill(it.suggest.reason === "up" ? copy.suggestUp : it.suggest.reason === "down" ? copy.suggestDown : copy.suggestSame, { load: ltr(`${it.suggest.load} kg`), change: ltr(`${it.suggest.change > 0 ? "+" : ""}${it.suggest.change}`) })}
                    </p>
                  )}
                </div>
              </div>
              {(it.steps.length > 0 || it.media) && (
                <details className="mt-3 text-[14px]">
                  <summary className="cursor-pointer text-mist hover:text-white">{copy.howTo}</summary>
                  <ol className="mt-2 grid list-decimal gap-1 ps-5 text-mist" dir="ltr">
                    {it.steps.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ol>
                  {it.media && (
                    <div className="mt-3 max-w-[560px]" data-demo>
                      <VideoPlayer value={it.media} title={it.name} playLabel={copy.watch} openLabel={copy.watch} />
                    </div>
                  )}
                </details>
              )}
            </div>
            <table className="w-full border-t border-white/10 text-[15px]">
              <thead>
                <tr className="text-[12px] font-semibold uppercase tracking-[0.06em] text-ash rtl:tracking-normal">
                  <th className="px-2 py-2 text-start font-semibold">{copy.set}</th>
                  <th className="px-2 py-2 text-start font-semibold">{copy.last}</th>
                  <th className="px-1 py-2 font-semibold">{copy.load}</th>
                  <th className="px-1 py-2 font-semibold">{copy.reps}</th>
                  <th className="px-1 py-2 font-semibold">{copy.rir}</th>
                  <th className="px-2 py-2">
                    <span className="sr-only">{copy.markDone}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows[it.key].map((r, i) => (
                  <tr key={i} className={cn("border-t border-white/5", r.done && "bg-emerald-500/10")} data-set-row={`${it.key}-${i + 1}`}>
                    <td className="px-2 py-2 font-bold text-white">{i + 1}</td>
                    <td className="px-2 py-2 text-[13px] text-ash" dir="ltr">
                      {it.last[i] ? (it.last[i].load ? `${it.last[i].load}×${it.last[i].reps}` : `${it.last[i].reps}`) : "—"}
                    </td>
                    {(["load", "reps", "rir"] as const).map((k) => (
                      <td key={k} className="px-1 py-1.5">
                        <input
                          value={r[k]}
                          inputMode="decimal"
                          dir="ltr"
                          aria-label={`${copy[k]} ${i + 1}`}
                          data-input={k}
                          onChange={(e) => update(it.key, i, { [k]: e.target.value.slice(0, 6) })}
                          className="w-full min-w-0 border-2 border-white/15 bg-navy px-1 py-2 text-center text-white focus:border-gold focus:outline-none"
                        />
                      </td>
                    ))}
                    <td className="px-2 py-1.5 text-center">
                      <button
                        type="button"
                        aria-pressed={r.done}
                        aria-label={`${copy.markDone} ${i + 1}`}
                        onClick={() => toggle(it, i)}
                        data-done
                        className={cn("inline-flex h-10 w-10 items-center justify-center border-2", r.done ? "border-emerald-400 bg-emerald-500 text-navy" : "border-white/25 text-white/40 hover:border-white")}
                      >
                        <Check className="h-5 w-5" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </li>
        ))}
      </ol>

      <label className="mt-8 grid gap-2 text-[14px] text-mist">
        {copy.notes}
        <textarea
          value={notes}
          maxLength={1000}
          rows={3}
          placeholder={copy.notesPlaceholder}
          onChange={(e) => {
            setNotes(e.target.value);
            setTouched(true);
            save(rows, e.target.value);
          }}
          className="border-2 border-white/15 bg-navy px-3 py-2 text-white focus:border-gold focus:outline-none"
        />
      </label>
      {result && !result.ok && (
        <p role="alert" className="mt-4 border-s-4 border-red-400 bg-red-500/10 p-3 text-red-200" data-finish-error>
          {copy.errors[result.error]}
        </p>
      )}

      <div className="sticky bottom-0 z-20 -mx-4 mt-6 flex items-center gap-3 border-t border-white/10 bg-navy/95 px-4 py-3 backdrop-blur md:-mx-6 md:px-6">
        {restEnd ? (
          <span className="flex flex-1 items-center gap-2 text-white" role="timer" aria-live="off" data-rest>
            <Timer className="h-5 w-5 text-gold" aria-hidden="true" />
            <span className="athletic text-[26px] tabular-nums">
              {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
            </span>
            <span className="text-[13px] text-ash">{copy.restLeft}</span>
            <button type="button" onClick={() => setRestEnd(null)} className="ms-2 text-[13px] text-sky hover:underline">
              {copy.skipRest}
            </button>
          </span>
        ) : (
          <span className="flex-1 text-[14px] text-mist" data-progress>
            {fill(copy.progress, { done: doneCount, total })}
          </span>
        )}
        <button type="button" onClick={finish} disabled={pending || doneCount === 0} className="btn-solid !min-h-[46px] disabled:opacity-50" data-finish>
          {pending ? copy.finishing : copy.finish}
        </button>
      </div>
    </div>
  );
}
