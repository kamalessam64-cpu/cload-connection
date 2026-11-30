"use client";

import { useActionState, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowDown, ArrowUp, ChevronDown, Plus, Trash2 } from "lucide-react";
import { saveCollectionAction, type CollectionSaveState } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import type { CollectionSpec, FieldSpec, Item } from "@/lib/collections";
import { cn } from "@/lib/utils";
import { ImageField } from "./ImageField";
import { ExamEditor } from "./ExamEditor";
import { parseExam } from "@/lib/exam";

type Bi = { en: string; ar: string };
type Lines = { en: string[] | string; ar: string[] | string };

let seq = 0;
const newId = () => `new-${Date.now().toString(36)}${(seq++).toString(36)}`;

function blankValue(f: FieldSpec, branchOptions: { value: string }[]): unknown {
  switch (f.type) {
    case "bi":
    case "biText":
      return { en: "", ar: "" };
    case "lines":
      return { en: [], ar: [] };
    case "bool":
      return false;
    case "select":
      return f.allowNone ? "" : (f.options === "branches" ? branchOptions : f.options ?? [])[0]?.value ?? "";
    default:
      return "";
  }
}

function labelOf(item: Item, spec: CollectionSpec): string {
  const v = item[spec.labelField] as Bi | string | undefined;
  const text = typeof v === "string" ? v : v?.en || v?.ar;
  return text?.trim() || `New ${spec.singular}`;
}

function FieldInput({ f, value, onChange, branchOptions }: { f: FieldSpec; value: unknown; onChange: (v: unknown) => void; branchOptions: { value: string; label: string }[] }) {
  const help = f.help ? <span className="text-[12px] text-ash">{f.help}</span> : null;
  switch (f.type) {
    case "bi":
    case "biText": {
      const v = (value ?? { en: "", ar: "" }) as Bi;
      const Comp = f.type === "bi" ? Input : Textarea;
      return (
        <div className="grid gap-3 md:grid-cols-2" data-field={f.key}>
          <Label>{f.label} (English)<Comp value={v.en} data-lang="en" onChange={(e: React.ChangeEvent<HTMLInputElement & HTMLTextAreaElement>) => onChange({ ...v, en: e.target.value })} className={f.type === "biText" ? "min-h-[90px]" : undefined} /></Label>
          <Label>{f.label} (عربي)<Comp value={v.ar} dir="rtl" data-lang="ar" onChange={(e: React.ChangeEvent<HTMLInputElement & HTMLTextAreaElement>) => onChange({ ...v, ar: e.target.value })} className={f.type === "biText" ? "min-h-[90px]" : undefined} /></Label>
          {help}
        </div>
      );
    }
    case "lines": {
      const v = (value ?? { en: [], ar: [] }) as Lines;
      const text = (x: string[] | string) => (Array.isArray(x) ? x.join("\n") : x);
      return (
        <div className="grid gap-3 md:grid-cols-2" data-field={f.key}>
          <Label>{f.label} (English)<Textarea value={text(v.en)} data-lang="en" onChange={(e) => onChange({ ...v, en: e.target.value })} className="min-h-[110px]" /></Label>
          <Label>{f.label} (عربي)<Textarea value={text(v.ar)} dir="rtl" data-lang="ar" onChange={(e) => onChange({ ...v, ar: e.target.value })} className="min-h-[110px]" /></Label>
        </div>
      );
    }
    case "image":
      return <div data-field={f.key}><ImageField value={String(value ?? "")} onChange={onChange} label={f.label} /></div>;
    case "select": {
      const options = f.options === "branches" ? branchOptions : f.options ?? [];
      return (
        <Label data-field={f.key} className="max-w-[360px]">{f.label}
          <Select value={String(value ?? "")} onChange={(e) => onChange(e.target.value)}>
            {f.allowNone && <option value="">None</option>}
            {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </Select>
        </Label>
      );
    }
    case "exam": {
      const exam = parseExam(typeof value === "string" ? value : "") ?? undefined;
      return (
        <div data-field={f.key} className="grid gap-2">
          <span className="text-[14px] text-mist">{f.label}</span>
          <details open={Boolean(exam)} className="rounded-[14px] border border-white/10 p-3">
            <summary className="cursor-pointer text-[14px] font-semibold text-gold">{exam ? `${exam.questions.length} questions` : "Add an exam"}</summary>
            <div className="mt-3">
              <ExamEditor exam={exam} noEssay onChange={onChange} />
            </div>
          </details>
        </div>
      );
    }
    case "file":
      return <div data-field={f.key}><ImageField kind="file" value={String(value ?? "")} onChange={onChange} label={f.label} /></div>;
    case "video":
      return (
        <div data-field={f.key} className="grid gap-2">
          <ImageField kind="video" value={String(value ?? "").startsWith("/api/media/") ? String(value) : ""} onChange={onChange} label={f.label} />
          <Label className="max-w-[560px]">or a YouTube / Vimeo link<Input type="url" placeholder="https://www.youtube.com/watch?v=..." value={String(value ?? "").startsWith("http") ? String(value) : ""} onChange={(e) => onChange(e.target.value)} data-video-link /></Label>
          {help}
        </div>
      );
    case "date":
      return <Label data-field={f.key} className="max-w-[220px]">{f.label}<Input type="date" value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} /></Label>;
    case "number":
      return <Label data-field={f.key} className="max-w-[320px]">{f.label}<Input type="number" min={0} inputMode="numeric" value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} />{help}</Label>;
    case "bool":
      return (
        <label data-field={f.key} className="flex w-fit cursor-pointer items-center gap-3 text-[14px] text-mist">
          <input type="checkbox" checked={value === true} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 accent-[#F0B82E]" />
          {f.label}
        </label>
      );
    case "month":
      return <Label data-field={f.key} className="max-w-[220px]">{f.label}<Input type="month" value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} /></Label>;
    case "textarea":
      return <Label data-field={f.key}>{f.label}<Textarea value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} /></Label>;
    default:
      return (
        <Label data-field={f.key}>{f.label}
          <Input type={f.type === "url" ? "url" : "text"} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} />
          {help}
        </Label>
      );
  }
}

/** Edits any content list: add, change, remove and reorder items, then save them all at once. */
export function CollectionEditor({ name, spec, initial, branchOptions }: { name: string; spec: CollectionSpec; initial: Item[]; branchOptions: { value: string; label: string }[] }) {
  const [items, setItems] = useState<Item[]>(initial);
  const [open, setOpen] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [state, action, pending] = useActionState<CollectionSaveState, FormData>(saveCollectionAction.bind(null, name), {});

  // after a save, show the list exactly as stored (final ids, unfinished items removed)
  const [seenSave, setSeenSave] = useState(state.savedAt);
  if (state.savedAt !== seenSave) {
    setSeenSave(state.savedAt);
    if (state.items) setItems(state.items as Item[]);
  }

  const update = (id: string, key: string, v: unknown) => {
    setItems((cur) => cur.map((it) => (it.id === id ? { ...it, [key]: v } : it)));
    setDirty(true);
  };
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    setItems(next);
    setDirty(true);
  };
  const add = () => {
    const item: Item = { id: newId() };
    for (const f of spec.fields) item[f.key] = blankValue(f, branchOptions);
    setItems((cur) => [...cur, item]);
    setOpen(item.id);
    setDirty(true);
  };

  return (
    <form
      action={(fd) => {
        setDirty(false);
        return action(fd);
      }}
      data-collection={name}
      className="grid gap-4"
    >
      <input type="hidden" name="json" value={JSON.stringify(items)} />

      <AnimatePresence initial={false}>
        {items.map((it, i) => {
          const isOpen = open === it.id;
          return (
            <motion.div
              key={it.id}
              layout
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, height: 0 }}
              data-item={it.id}
              className={cn("rounded-[20px] border bg-navy-deep transition-colors", isOpen ? "border-gold/60" : "border-white/10")}
            >
              <div className="flex items-center gap-2 px-4 py-3">
                <button type="button" className="flex flex-1 items-center gap-3 text-start" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : it.id)} data-item-toggle>
                  <ChevronDown className={cn("h-4 w-4 text-gold transition-transform", isOpen && "rotate-180")} aria-hidden="true" />
                  <span className="text-[17px] text-white">{labelOf(it, spec)}</span>
                  {name === "branches" && !String(it.id).startsWith("new-") && <span className="text-[12px] text-ash">/{it.id}</span>}
                </button>
                <button type="button" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)} className="rounded-full p-1.5 text-ash hover:bg-white/10 hover:text-white disabled:opacity-30"><ArrowUp className="h-4 w-4" /></button>
                <button type="button" aria-label="Move down" disabled={i === items.length - 1} onClick={() => move(i, 1)} className="rounded-full p-1.5 text-ash hover:bg-white/10 hover:text-white disabled:opacity-30"><ArrowDown className="h-4 w-4" /></button>
                <button
                  type="button"
                  aria-label={`Remove ${labelOf(it, spec)}`}
                  data-remove
                  onClick={() => {
                    setItems((cur) => cur.filter((x) => x.id !== it.id));
                    setDirty(true);
                  }}
                  className="rounded-full p-1.5 text-ash hover:bg-red-500/10 hover:text-red-300"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              {isOpen && (
                <div className="grid gap-5 border-t border-white/10 p-5">
                  {name === "branches" && (
                    <Label className="max-w-[360px]">Web address (letters, numbers and dashes)
                      <Input value={String(it.id).startsWith("new-") ? "" : String(it.id)} placeholder="youth-academy" data-branch-slug onChange={(e) => {
                        const v = e.target.value;
                        setItems((cur) => cur.map((x) => (x === it ? { ...x, id: v || newId() } : x)));
                        setOpen(v || null);
                        setDirty(true);
                      }} />
                    </Label>
                  )}
                  {spec.fields.map((f) => (
                    <FieldInput key={f.key} f={f} value={it[f.key]} branchOptions={branchOptions} onChange={(v) => update(it.id, f.key, v)} />
                  ))}
                </div>
              )}
            </motion.div>
          );
        })}
      </AnimatePresence>

      <button type="button" onClick={add} data-add-item className="inline-flex w-fit items-center gap-2 text-[14px] font-semibold text-gold hover:text-gold-bright">
        <Plus className="h-4 w-4" /> Add {spec.singular}
      </button>

      <div className="sticky bottom-4 z-10 flex flex-wrap items-center gap-4 rounded-[20px] border border-white/10 bg-navy/95 p-4 backdrop-blur">
        <Button type="submit" disabled={pending} data-save-collection>{pending ? "Saving" : "Save changes"}</Button>
        <span className="text-[14px] text-ash" aria-live="polite" data-save-status>
          {dirty
            ? "You have unsaved changes."
            : state.error
              ? state.error
              : state.ok
                ? `Saved ${state.count} ${state.count === 1 ? spec.singular : spec.plural}.${state.dropped ? ` ${state.dropped} unfinished item${state.dropped === 1 ? " was" : "s were"} left out (fill in the required fields).` : ""}`
                : ""}
        </span>
      </div>
    </form>
  );
}
