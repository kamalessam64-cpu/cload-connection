"use client";

import { useActionState, useState } from "react";
import { FileUp, Trash2, ArrowUp, ArrowDown, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { splitCourse, type ImportPlan, type ImportedModule } from "@/lib/course-import";
import type { ImportState } from "@/app/admin/actions";

const ACCEPT = ".docx,.md,.markdown,.txt,.html,.htm";

/** Reads a Word, Markdown, text or HTML file in the browser and returns its HTML. */
async function fileToHtml(file: File): Promise<string> {
  const name = file.name.toLowerCase();
  if (name.endsWith(".docx")) {
    const mammoth = await import("mammoth");
    const { value } = await mammoth.convertToHtml({ arrayBuffer: await file.arrayBuffer() });
    return value;
  }
  const text = await file.text();
  if (name.endsWith(".html") || name.endsWith(".htm")) return text;
  return textToHtml(text);
}

async function textToHtml(text: string): Promise<string> {
  const { marked } = await import("marked");
  return marked.parse(text, { async: false }) as string;
}

/**
 * Course upload: pick a file (or paste the text), see the modules and lessons it splits into, rename or remove
 * any of them, then add them all to the course in one step.
 */
export function CourseImporter({ courseTitle, action }: { courseTitle: string; action: (prev: ImportState, form: FormData) => Promise<ImportState> }) {
  const [plan, setPlan] = useState<ImportPlan | null>(null);
  const [modules, setModules] = useState<ImportedModule[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [paste, setPaste] = useState("");
  const [drag, setDrag] = useState(false);
  const [size, setSize] = useState(700);
  const [html, setHtml] = useState<string | null>(null);
  const [state, formAction] = useActionState(action, {});

  function split(source: string, words = size) {
    const doc = new DOMParser().parseFromString(source, "text/html");
    const p = splitCourse(doc.body, courseTitle, words);
    if (p.modules.length === 0) {
      setError("No text was found in this file.");
      return;
    }
    setPlan(p);
    setModules(p.modules);
  }

  async function read(file: File) {
    setError(null);
    setBusy(true);
    try {
      if (!/\.(docx|md|markdown|txt|html?)$/i.test(file.name)) throw new Error("type");
      if (file.size > 40 * 1024 * 1024) throw new Error("size");
      const h = await fileToHtml(file);
      setHtml(h);
      split(h);
    } catch (e) {
      setError(
        e instanceof Error && e.message === "type"
          ? "Please choose a Word (.docx), Markdown (.md) or text (.txt) file. For a PDF, open it in Word and save it as .docx first."
          : e instanceof Error && e.message === "size"
            ? "This file is larger than 40 MB. Split it into a few files and upload them one by one."
            : "This file could not be read. Try saving it again as .docx.",
      );
    } finally {
      setBusy(false);
    }
  }

  const edit = (fn: (m: ImportedModule[]) => ImportedModule[]) => setModules((cur) => fn(structuredClone(cur)));
  const lessonCount = modules.reduce((n, m) => n + m.lessons.length, 0);
  const method = plan?.method === "headings" ? "the file's headings" : plan?.method === "titles" ? "titles such as “Week 1” or “Phase 2”" : "length (the file has no titles)";

  if (state.ok) {
    return (
      <div className="rounded-[20px] border border-gold/50 bg-gold/5 p-5" data-import-done>
        <p className="text-[18px] text-white">
          Added {state.modules} module{state.modules === 1 ? "" : "s"} and {state.lessons} lesson{state.lessons === 1 ? "" : "s"}.
        </p>
        <p className="mt-1 text-[14px] text-ash">They are at the end of the curriculum below. Open any lesson to add a video, a file or a quiz.</p>
        <Button type="button" variant="outline" size="sm" className="mt-4" onClick={() => location.reload()}>
          Upload another file
        </Button>
      </div>
    );
  }

  return (
    <div className="grid gap-5" data-course-import>
      {!plan && (
        <>
          <label
            onDragOver={(e) => {
              e.preventDefault();
              setDrag(true);
            }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDrag(false);
              const f = e.dataTransfer.files[0];
              if (f) read(f);
            }}
            className={`flex cursor-pointer flex-col items-center gap-3 rounded-[20px] border-2 border-dashed p-8 text-center transition ${drag ? "border-gold bg-gold/5" : "border-white/25 hover:border-gold"}`}
          >
            <FileUp className="h-8 w-8 text-gold" aria-hidden="true" />
            <span className="text-[16px] text-white">{busy ? "Reading the file…" : "Drop your course file here, or tap to choose it"}</span>
            <span className="text-[13px] text-ash">Word (.docx), Markdown (.md) or text (.txt). Headings become modules and lessons.</span>
            <input type="file" accept={ACCEPT} className="sr-only" data-import-file onChange={(e) => e.target.files?.[0] && read(e.target.files[0])} />
          </label>
          <details className="rounded-[16px] bg-navy-deep">
            <summary className="cursor-pointer px-4 py-3 text-[14px] text-mist">Or paste the text instead</summary>
            <div className="grid gap-3 p-4 pt-0">
              <textarea
                value={paste}
                onChange={(e) => setPaste(e.target.value)}
                rows={8}
                placeholder={"# Week 1: Foundations\n## Lesson 1: Movement screen\nText of the lesson…"}
                className="w-full rounded-[12px] border border-white/15 bg-transparent p-3 text-[14px] text-white"
                data-import-paste
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!paste.trim()}
                onClick={async () => {
                  const h = await textToHtml(paste);
                  setHtml(h);
                  split(h);
                }}
              >
                <Wand2 className="h-4 w-4" aria-hidden="true" />
                Split into lessons
              </Button>
            </div>
          </details>
        </>
      )}

      {error && (
        <p role="alert" className="text-[14px] text-red-300">
          {error}
        </p>
      )}

      {plan && (
        <form action={formAction} className="grid gap-5" data-import-preview>
          <div className="rounded-[16px] bg-navy-deep p-4 text-[14px] text-mist">
            Found <strong className="text-white">{modules.length} modules</strong> and <strong className="text-white">{lessonCount} lessons</strong>, split by {method}.
            {plan.images > 0 && ` The file has ${plan.images} picture${plan.images === 1 ? "" : "s"}; add them to the lessons after this step.`}
            {plan.method !== "headings" && (
              <label className="mt-3 flex flex-wrap items-center gap-2">
                Words per lesson
                <select
                  value={size}
                  onChange={(e) => {
                    const n = Number(e.target.value);
                    setSize(n);
                    if (html) split(html, n);
                  }}
                  className="rounded-[8px] border border-white/15 bg-navy px-2 py-1 text-white"
                >
                  {[400, 700, 1000, 1500].map((n) => (
                    <option key={n} value={n}>
                      about {n}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>

          <ol className="grid gap-4">
            {modules.map((m, mi) => (
              <li key={mi} className="rounded-[16px] border border-white/10 p-4" data-import-module>
                <div className="flex items-center gap-2">
                  <span className="text-[13px] text-gold">Module {mi + 1}</span>
                  <input
                    value={m.title}
                    onChange={(e) => edit((all) => ((all[mi].title = e.target.value), all))}
                    aria-label={`Module ${mi + 1} title`}
                    className="min-w-0 flex-1 rounded-[10px] border border-white/15 bg-transparent px-3 py-2 text-[15px] text-white"
                  />
                  <button type="button" aria-label="Remove module" onClick={() => edit((all) => all.filter((_, i) => i !== mi))} className="grid h-10 w-10 place-items-center text-ash hover:text-red-300">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <ul className="mt-3 grid gap-2">
                  {m.lessons.map((l, li) => (
                    <li key={li} className="flex items-center gap-2 rounded-[12px] bg-navy-deep px-3 py-2" data-import-lesson>
                      <span className="w-6 text-[12px] text-ash">{li + 1}</span>
                      <input
                        value={l.title}
                        onChange={(e) => edit((all) => ((all[mi].lessons[li].title = e.target.value), all))}
                        aria-label={`Lesson ${li + 1} title`}
                        className="min-w-0 flex-1 bg-transparent text-[14px] text-white outline-none focus:underline"
                      />
                      <span className="hidden text-[12px] text-ash sm:inline">{l.words} words</span>
                      <button
                        type="button"
                        aria-label="Move up"
                        disabled={li === 0 && mi === 0}
                        onClick={() =>
                          edit((all) => {
                            const [x] = all[mi].lessons.splice(li, 1);
                            if (li > 0) all[mi].lessons.splice(li - 1, 0, x);
                            else all[mi - 1].lessons.push(x);
                            return all.filter((mm) => mm.lessons.length > 0);
                          })
                        }
                        className="grid h-9 w-9 place-items-center text-ash hover:text-white disabled:opacity-30"
                      >
                        <ArrowUp className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        aria-label="Move down"
                        disabled={li === m.lessons.length - 1 && mi === modules.length - 1}
                        onClick={() =>
                          edit((all) => {
                            const [x] = all[mi].lessons.splice(li, 1);
                            if (li < all[mi].lessons.length) all[mi].lessons.splice(li + 1, 0, x);
                            else all[mi + 1].lessons.unshift(x);
                            return all.filter((mm) => mm.lessons.length > 0);
                          })
                        }
                        className="grid h-9 w-9 place-items-center text-ash hover:text-white disabled:opacity-30"
                      >
                        <ArrowDown className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        aria-label="Remove lesson"
                        onClick={() => edit((all) => ((all[mi].lessons = all[mi].lessons.filter((_, i) => i !== li)), all.filter((mm) => mm.lessons.length > 0)))}
                        className="grid h-9 w-9 place-items-center text-ash hover:text-red-300"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>

          <input type="hidden" name="plan" value={JSON.stringify(modules)} />
          <div className="flex flex-wrap items-center gap-4 text-[14px] text-mist">
            <label className="flex items-center gap-2">
              The file is in
              <select name="language" defaultValue={plan.language} className="rounded-[8px] border border-white/15 bg-navy px-2 py-1 text-white">
                <option value="en">English</option>
                <option value="ar">Arabic</option>
              </select>
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" name="both" defaultChecked />
              Show the same text in both languages until it is translated
            </label>
          </div>
          {state.error && (
            <p role="alert" className="text-[14px] text-red-300">
              {state.error}
            </p>
          )}
          <div className="flex flex-wrap gap-3">
            <SubmitButton pendingText="Adding lessons" disabled={lessonCount === 0} data-import-save>
              Add {lessonCount} lessons to the course
            </SubmitButton>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setPlan(null);
                setModules([]);
                setHtml(null);
              }}
            >
              Choose another file
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
