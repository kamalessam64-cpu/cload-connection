"use client";

import { useEffect, useRef, useState } from "react";
import { Plus, Search, X } from "lucide-react";
import { foodName } from "@/lib/nutrition";

export type PickedFood = { id: string; name: string; nameAr?: string; kcal: number; protein: number; carbs: number; fat: number; fiber: number; portions: { label: string; grams: number }[]; custom?: boolean };
export type PickerCopy = { title: string; search: string; searching: string; noResults: string; close: string; per100: string; yours: string };

export { foodName };

/** Search dialog over the food database (USDA plus the coach's own foods). */
export function FoodPicker({ lang, copy, onPick, onClose }: { lang: string; copy: PickerCopy; onPick: (f: PickedFood) => void; onClose: () => void }) {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<PickedFood[] | null>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    input.current?.focus();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);
  useEffect(() => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => {
      fetch(`/api/foods?q=${encodeURIComponent(q)}`, { signal: ctrl.signal })
        .then((r) => r.json())
        .then((j: { results?: PickedFood[] }) => setHits(j.results ?? []))
        .catch(() => {});
    }, 200);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [q]);

  return (
    <div role="dialog" aria-modal="true" aria-label={copy.title} className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 md:items-center md:p-6" onClick={(e) => e.target === e.currentTarget && onClose()} data-food-picker>
      <div className="flex max-h-[85vh] w-full max-w-[680px] flex-col border-t-4 border-gold bg-navy-deep">
        <div className="flex items-center gap-2 border-b border-white/10 p-4">
          <Search className="h-5 w-5 text-ash" aria-hidden="true" />
          <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder={copy.search} aria-label={copy.search} className="min-w-0 flex-1 bg-transparent text-[17px] text-white outline-none" data-food-search />
          <button type="button" onClick={onClose} aria-label={copy.close} className="p-2 text-white hover:text-gold">
            <X className="h-5 w-5" />
          </button>
        </div>
        <ul className="overflow-y-auto p-2" aria-live="polite">
          {hits === null && <li className="p-4 text-mist">{copy.searching}</li>}
          {hits?.length === 0 && <li className="p-4 text-mist">{copy.noResults}</li>}
          {hits?.map((f) => (
            <li key={f.id}>
              <button type="button" onClick={() => onPick(f)} className="flex w-full items-center gap-3 px-3 py-2.5 text-start hover:bg-white/5" data-food={f.id}>
                <span className="flex-1">
                  <span className="block text-white">
                    {foodName(f, lang)}
                    {f.custom && <span className="ms-2 bg-sky/20 px-1.5 py-0.5 text-[12px] font-bold uppercase text-sky">{copy.yours}</span>}
                  </span>
                  {lang === "ar" && f.nameAr && <span className="block text-[12px] text-ash" dir="ltr">{f.name}</span>}
                  <span className="text-[12px] text-ash" dir="ltr">
                    {copy.per100}: {Math.round(f.kcal)} kcal · P {f.protein} · C {f.carbs} · F {f.fat}
                  </span>
                </span>
                <Plus className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
