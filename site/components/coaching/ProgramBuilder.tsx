"use client";

import { startTransition, useActionState, useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Plus, Search, Trash2, X } from "lucide-react";
import { saveProgramAction, type SaveState } from "@/app/[locale]/coach/actions";
import type { ProgramDay, ProgramItem } from "@/lib/coaching";
import { cn } from "@/lib/utils";

type Hit = { id: string; name: string; bodyPart: string; equipment: string; target: string; custom: boolean };

export type BuilderCopy = Record<
  | "name" | "notes" | "day" | "addDay" | "dayName" | "removeDay" | "addExercise" | "search" | "searching" | "noResults" | "allParts"
  | "progression" | "progressionHint" | "sets" | "reps" | "load" | "rir" | "rest" | "tempo" | "group" | "itemNotes" | "remove" | "up" | "down" | "save" | "saving" | "saved" | "unsaved" | "empty" | "close",
  string
> & { parts: Record<string, string> };

let seq = 0;
const uid = (p: string) => `${p}${Date.now().toString(36)}${(seq++).toString(36)}`.slice(0, 24);

const cell = "w-full border-2 border-white/15 bg-navy px-2 py-1.5 text-[15px] font-normal text-white focus:border-gold focus:outline-none";

/** Builds a weekly program: days, exercises from the library, and sets, reps, load, effort, rest and tempo for each. */
export function ProgramBuilder({ locale, programId, initial, names, parts, copy }: { locale: string; programId: number; initial: { name: string; notes: string; days: ProgramDay[]; progression: boolean }; names: Record<string, string>; parts: readonly string[]; copy: BuilderCopy }) {
  const [name, setName] = useState(initial.name);
  const [notes, setNotes] = useState(initial.notes);
  const [progression, setProgression] = useState(initial.progression);
  const [days, setDays] = useState<ProgramDay[]>(initial.days.length ? initial.days : [{ key: "d1", name: `${copy.day} 1`, items: [] }]);
  const [labels, setLabels] = useState<Record<string, string>>(names);
  const [dirty, setDirty] = useState(false);
  const [picker, setPicker] = useState<string | null>(null);
  const [state, action, pending] = useActionState<SaveState, FormData>(saveProgramAction.bind(null, locale, programId), {});

  const change = (fn: (d: ProgramDay[]) => ProgramDay[]) => {
    setDays(fn);
    setDirty(true);
  };
  const setItem = (dk: string, ik: string, patch: Partial<ProgramItem>) => change((ds) => ds.map((d) => (d.key !== dk ? d : { ...d, items: d.items.map((i) => (i.key === ik ? { ...i, ...patch } : i)) })));
  const move = <T,>(list: T[], i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= list.length) return list;
    const next = [...list];
    [next[i], next[j]] = [next[j], next[i]];
    return next;
  };

  function save() {
    const fd = new FormData();
    fd.set("name", name);
    fd.set("notes", notes);
    fd.set("days", JSON.stringify(days));
    fd.set("progression", progression ? "1" : "0");
    setDirty(false);
    startTransition(() => action(fd));
  }

  return (
    <div className="grid gap-8" data-builder>
      <div className="grid gap-4 md:grid-cols-[1fr_1fr]">
        <label className="grid gap-2 text-[14px] text-mist">
          {copy.name}
          <input value={name} maxLength={80} onChange={(e) => (setName(e.target.value), setDirty(true))} className={cn(cell, "py-3 text-[18px]")} data-program-name />
        </label>
        <label className="grid gap-2 text-[14px] text-mist">
          {copy.notes}
          <textarea value={notes} maxLength={2000} rows={2} onChange={(e) => (setNotes(e.target.value), setDirty(true))} className={cell} />
        </label>
      </div>

      <label className="flex items-start gap-3 border border-white/10 bg-navy-deep p-4 text-[14px]">
        <input type="checkbox" checked={progression} onChange={(e) => (setProgression(e.target.checked), setDirty(true))} className="mt-1 h-4 w-4 accent-[#F0B82E]" data-progression />
        <span>
          <span className="block font-semibold text-white">{copy.progression}</span>
          <span className="text-mist">{copy.progressionHint}</span>
        </span>
      </label>

      {days.map((d, di) => (
        <section key={d.key} className="border-t-4 border-gold bg-navy-deep p-4 md:p-6" data-day={d.key}>
          <div className="flex flex-wrap items-center gap-3">
            <input value={d.name} maxLength={40} aria-label={copy.dayName} onChange={(e) => change((ds) => ds.map((x) => (x.key === d.key ? { ...x, name: e.target.value } : x)))} className={cn(cell, "athletic max-w-[320px] py-2 text-[24px] not-italic")} data-day-name />
            <span className="ms-auto flex gap-1">
              <button type="button" aria-label={copy.up} disabled={di === 0} onClick={() => change((ds) => move(ds, di, -1))} className="p-2 text-ash hover:text-white disabled:opacity-30"><ArrowUp className="h-4 w-4" /></button>
              <button type="button" aria-label={copy.down} disabled={di === days.length - 1} onClick={() => change((ds) => move(ds, di, 1))} className="p-2 text-ash hover:text-white disabled:opacity-30"><ArrowDown className="h-4 w-4" /></button>
              <button type="button" aria-label={copy.removeDay} disabled={days.length === 1} onClick={() => change((ds) => ds.filter((x) => x.key !== d.key))} className="p-2 text-ash hover:text-red-300 disabled:opacity-30"><Trash2 className="h-4 w-4" /></button>
            </span>
          </div>

          {d.items.length === 0 && <p className="mt-4 text-mist">{copy.empty}</p>}
          <ol className="mt-4 grid gap-3">
            {d.items.map((it, ii) => (
              <li key={it.key} className={cn("border border-white/10 bg-navy p-3", it.group && "border-s-4 border-s-sky")} data-item={it.exerciseId}>
                <div className="flex items-center gap-2">
                  <span className="w-6 text-[13px] font-bold text-gold">{it.group || ii + 1}</span>
                  <span className="flex-1 font-semibold capitalize text-white">{labels[it.exerciseId] ?? it.exerciseId}</span>
                  <button type="button" aria-label={copy.up} disabled={ii === 0} onClick={() => change((ds) => ds.map((x) => (x.key === d.key ? { ...x, items: move(x.items, ii, -1) } : x)))} className="p-1.5 text-ash hover:text-white disabled:opacity-30"><ArrowUp className="h-4 w-4" /></button>
                  <button type="button" aria-label={copy.down} disabled={ii === d.items.length - 1} onClick={() => change((ds) => ds.map((x) => (x.key === d.key ? { ...x, items: move(x.items, ii, 1) } : x)))} className="p-1.5 text-ash hover:text-white disabled:opacity-30"><ArrowDown className="h-4 w-4" /></button>
                  <button type="button" aria-label={copy.remove} onClick={() => change((ds) => ds.map((x) => (x.key === d.key ? { ...x, items: x.items.filter((y) => y.key !== it.key) } : x)))} className="p-1.5 text-ash hover:text-red-300"><X className="h-4 w-4" /></button>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-7">
                  {(
                    [
                      ["sets", "number", it.sets],
                      ["reps", "text", it.reps],
                      ["load", "text", it.load],
                      ["rir", "number", it.rir ?? ""],
                      ["rest", "number", it.rest],
                      ["tempo", "text", it.tempo],
                      ["group", "text", it.group],
                    ] as const
                  ).map(([k, type, v]) => (
                    <label key={k} className="grid gap-1 text-[12px] font-semibold uppercase tracking-[0.06em] text-ash rtl:tracking-normal">
                      {copy[k]}
                      <input
                        type={type}
                        value={v}
                        inputMode={type === "number" || k === "load" ? "decimal" : undefined}
                        maxLength={k === "group" ? 1 : 12}
                        data-field={k}
                        onChange={(e) => {
                          const raw = e.target.value;
                          setItem(d.key, it.key, k === "sets" || k === "rest" ? { [k]: Number(raw) } : k === "rir" ? { rir: raw === "" ? null : Number(raw) } : k === "group" ? { group: raw.toUpperCase() } : { [k]: raw });
                        }}
                        className={cell}
                      />
                    </label>
                  ))}
                </div>
                <input value={it.notes} maxLength={200} placeholder={copy.itemNotes} onChange={(e) => setItem(d.key, it.key, { notes: e.target.value })} className={cn(cell, "mt-2")} />
              </li>
            ))}
          </ol>

          <button type="button" onClick={() => setPicker(d.key)} className="btn-line mt-4 !min-h-[42px] !text-[14px]" data-add-exercise>
            <Plus className="h-4 w-4" aria-hidden="true" /> {copy.addExercise}
          </button>
        </section>
      ))}

      <button type="button" disabled={days.length >= 7} onClick={() => change((ds) => [...ds, { key: uid("d"), name: `${copy.day} ${ds.length + 1}`, items: [] }])} className="btn-line w-fit disabled:opacity-40" data-add-day>
        <Plus className="h-5 w-5" aria-hidden="true" /> {copy.addDay}
      </button>

      <div className="sticky bottom-0 z-20 -mx-6 flex flex-wrap items-center gap-4 border-t border-white/10 bg-navy/95 px-6 py-4 backdrop-blur">
        <button type="button" onClick={save} disabled={pending} className="btn-solid disabled:opacity-60" data-save-program>
          {pending ? copy.saving : copy.save}
        </button>
        <span className="text-[14px]" data-save-state>
          {dirty ? <span className="text-gold">{copy.unsaved}</span> : state.ok ? <span className="text-emerald-400">{copy.saved}</span> : null}
        </span>
      </div>

      {picker && (
        <ExercisePicker
          parts={parts}
          copy={copy}
          onClose={() => setPicker(null)}
          onPick={(h) => {
            setLabels((l) => ({ ...l, [h.id]: h.name }));
            change((ds) => ds.map((x) => (x.key === picker ? { ...x, items: [...x.items, { key: uid("i"), exerciseId: h.id, sets: 3, reps: "8-12", load: "", rir: 2, rest: 90, tempo: "", notes: "", group: "" }] } : x)));
          }}
        />
      )}
    </div>
  );
}

function ExercisePicker({ parts, copy, onClose, onPick }: { parts: readonly string[]; copy: BuilderCopy; onClose: () => void; onPick: (h: Hit) => void }) {
  const [q, setQ] = useState("");
  const [part, setPart] = useState("");
  const [hits, setHits] = useState<Hit[] | null>(null);
  const [added, setAdded] = useState<string[]>([]);
  const input = useRef<HTMLInputElement>(null);
  const url = useMemo(() => `/api/coach/exercises?q=${encodeURIComponent(q)}&body=${encodeURIComponent(part)}`, [q, part]);

  useEffect(() => {
    input.current?.focus();
  }, []);
  useEffect(() => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => {
      fetch(url, { signal: ctrl.signal })
        .then((r) => r.json())
        .then((j: { results?: Hit[] }) => setHits(j.results ?? []))
        .catch(() => {});
    }, 200);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [url]);

  return (
    <div role="dialog" aria-modal="true" aria-label={copy.addExercise} className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 md:items-center md:p-6" onClick={(e) => e.target === e.currentTarget && onClose()} data-picker>
      <div className="flex max-h-[85vh] w-full max-w-[720px] flex-col border-t-4 border-gold bg-navy-deep">
        <div className="flex items-center gap-2 border-b border-white/10 p-4">
          <Search className="h-5 w-5 text-ash" aria-hidden="true" />
          <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder={copy.search} className="min-w-0 flex-1 bg-transparent text-[17px] text-white outline-none" data-picker-search />
          <select value={part} onChange={(e) => setPart(e.target.value)} className="border border-white/20 bg-navy px-2 py-1 text-[14px]" aria-label={copy.allParts}>
            <option value="">{copy.allParts}</option>
            {parts.map((p) => (
              <option key={p} value={p}>
                {copy.parts[p] ?? p}
              </option>
            ))}
          </select>
          <button type="button" onClick={onClose} aria-label={copy.close} className="p-2 text-white hover:text-gold"><X className="h-5 w-5" /></button>
        </div>
        <ul className="overflow-y-auto p-2" aria-live="polite">
          {hits === null && <li className="p-4 text-mist">{copy.searching}</li>}
          {hits?.length === 0 && <li className="p-4 text-mist">{copy.noResults}</li>}
          {hits?.map((h) => (
            <li key={h.id}>
              <button
                type="button"
                onClick={() => {
                  onPick(h);
                  setAdded((a) => [...a, h.id]);
                }}
                className="flex w-full items-center gap-3 px-3 py-2.5 text-start hover:bg-white/5"
                data-pick={h.id}
              >
                <span className="flex-1">
                  <span className="block capitalize text-white">{h.name}</span>
                  <span className="text-[12px] text-ash">{[copy.parts[h.bodyPart] ?? h.bodyPart, h.equipment, h.target].join(" · ")}</span>
                </span>
                {added.includes(h.id) ? <span className="text-[13px] text-emerald-400">✓</span> : <Plus className="h-4 w-4 text-gold" aria-hidden="true" />}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
