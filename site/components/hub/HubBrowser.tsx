"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
import { HubCard, type HubCardItem } from "./HubCard";

/** Filters the knowledge hub by type and topic without reloading the page. */
export function HubBrowser({
  items,
  kinds,
  topics,
  copy,
}: {
  items: HubCardItem[];
  kinds: { value: string; label: string }[];
  topics: { value: string; label: string }[];
  copy: { all: string; type: string; topic: string; empty: string; withExam: string };
}) {
  const reduce = useReducedMotion();
  const [kind, setKind] = useState<string | null>(null);
  const [topic, setTopic] = useState<string | null>(null);
  const [exam, setExam] = useState(false);

  const shown = useMemo(
    () => items.filter((i) => (!kind || i.kind === kind) && (!topic || i.topic === topic) && (!exam || Boolean(i.examLabel))),
    [items, kind, topic, exam],
  );
  const usedTopics = topics.filter((t) => items.some((i) => i.topic === t.value));
  const [first, ...rest] = shown;
  const filtered = Boolean(kind || topic || exam);

  const chip = (active: boolean) =>
    cn(
      "border-2 px-4 py-2 text-[13px] font-bold uppercase tracking-[0.06em] transition-colors rtl:tracking-normal",
      active ? "border-gold bg-gold text-navy" : "border-white/20 text-white hover:border-gold hover:text-gold",
    );

  return (
    <div>
      <div className="flex flex-col gap-4 border-b border-white/10 pb-8 lg:flex-row lg:items-center lg:justify-between" data-hub-filters>
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label={copy.type}>
          <button type="button" className={chip(!kind)} aria-pressed={!kind} onClick={() => setKind(null)}>
            {copy.all}
          </button>
          {kinds.map((k) => (
            <button key={k.value} type="button" data-filter-kind={k.value} className={chip(kind === k.value)} aria-pressed={kind === k.value} onClick={() => setKind((c) => (c === k.value ? null : k.value))}>
              {k.label}
            </button>
          ))}
          <button type="button" data-filter-exam className={chip(exam)} aria-pressed={exam} onClick={() => setExam((v) => !v)}>
            {copy.withExam}
          </button>
        </div>
        <label className="flex items-center gap-3 text-[13px] font-semibold uppercase text-ash">
          {copy.topic}
          <select value={topic ?? ""} onChange={(e) => setTopic(e.target.value || null)} data-filter-topic className="border-2 border-white/20 bg-navy px-3 py-2 text-[14px] normal-case text-white focus:border-gold focus:outline-none">
            <option value="">{copy.all}</option>
            {usedTopics.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {shown.length === 0 ? (
        <p className="py-16 text-center text-mist" data-empty>
          {copy.empty}
        </p>
      ) : (
        <motion.div layout={!reduce} className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3" aria-live="polite">
          <AnimatePresence mode="popLayout">
            {[first, ...rest].map((i, n) => (
              <motion.div
                key={i.id}
                layout={!reduce}
                initial={reduce ? false : { opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? undefined : { opacity: 0, scale: 0.97 }}
                transition={{ duration: 0.35, delay: reduce ? 0 : Math.min(n * 0.05, 0.25) }}
                className={cn(n === 0 && !filtered && "md:col-span-2 lg:col-span-3")}
              >
                <HubCard item={i} large={n === 0 && !filtered} />
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      )}
    </div>
  );
}
