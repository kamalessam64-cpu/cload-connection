/**
 * Turns a course document (Word, Markdown or pasted text, already turned into HTML) into modules and lessons.
 *
 * How the parts are found:
 * - Real headings first. The biggest heading level used becomes the modules and the next one the lessons.
 *   With only one heading level, each heading becomes a lesson inside one module.
 * - Without real headings, short lines that look like titles become headings: "Week 3", "Phase 2: Speed",
 *   "Module 1", "Lesson 4", "Chapter 5", "Unit 2", and the Arabic "الأسبوع", "المرحلة", "الوحدة", "الدرس", "الفصل".
 * - With no titles at all, the text is cut into lessons of about 700 words at paragraph breaks.
 * Deeper headings stay inside the lesson text. Pictures are counted, not imported (they are added per lesson).
 */

export type ImportedLesson = { title: string; body: string; words: number };
export type ImportedModule = { title: string; lessons: ImportedLesson[] };
export type ImportPlan = { modules: ImportedModule[]; images: number; method: "headings" | "titles" | "length"; language: "en" | "ar" };

/** level 0 is body text (md); 1 to 6 are headings (text). */
type Block = { level: number; text: string; md: string };

const END = String.raw`(?=$|[\s:：\-–—.،,)])`;
/** Title words by rank: rank 1 groups the most (a phase holds weeks, a week holds lessons). */
const RANKS: [number, string][] = [
  [1, "phase|part|unit|module|chapter|المرحلة|الوحدة|الفصل|الجزء|القسم"],
  [2, "week|الأسبوع|الاسبوع"],
  [3, "lesson|session|day|section|lecture|الدرس|اليوم|المحاضرة|الجلسة"],
];
const titleRank = (text: string): number | null => {
  for (const [rank, words] of RANKS) {
    if (new RegExp(String.raw`^(?:${words})\s*(?:[\d٠-٩]+|[IVX]+\b|ال\S+|\S+)${END}`, "iu").test(text)) return rank;
  }
  return null;
};

const clean = (s: string) => s.replace(/\s+/g, " ").trim();
const wordCount = (s: string) => (s.match(/[\p{L}\p{N}]+/gu) ?? []).length;

/** Markdown for one element's inline content. */
function inline(node: Node): string {
  let out = "";
  node.childNodes.forEach((c) => {
    if (c.nodeType === 3) out += (c.textContent ?? "").replace(/\s+/g, " ");
    else if (c.nodeType === 1) {
      const el = c as Element;
      const tag = el.tagName.toLowerCase();
      const inner = inline(el);
      if (!inner.trim() && tag !== "br") return;
      if (tag === "strong" || tag === "b") out += `**${inner.trim()}** `;
      else if (tag === "em" || tag === "i") out += `*${inner.trim()}* `;
      else if (tag === "a") {
        const href = el.getAttribute("href") ?? "";
        out += /^https?:\/\//.test(href) ? `[${inner.trim()}](${href})` : inner;
      } else if (tag === "br") out += "  \n";
      else if (tag === "sup") out += `^${inner.trim()}`;
      else out += inner;
    }
  });
  return out.replace(/ +\*\*/g, " **").replace(/ {2,}(?!\n)/g, " ");
}

function table(el: Element): string {
  const rows = Array.from(el.querySelectorAll("tr")).map((tr) => Array.from(tr.children).map((td) => clean(inline(td)).replace(/\|/g, "\\|")));
  if (rows.length === 0) return "";
  const width = Math.max(...rows.map((r) => r.length));
  const pad = (r: string[]) => `| ${[...r, ...Array(width - r.length).fill("")].join(" | ")} |`;
  return [pad(rows[0]), `| ${Array(width).fill("---").join(" | ")} |`, ...rows.slice(1).map(pad)].join("\n");
}

function list(el: Element, depth = 0): string {
  const ordered = el.tagName.toLowerCase() === "ol";
  return Array.from(el.children)
    .filter((li) => li.tagName.toLowerCase() === "li")
    .map((li, i) => {
      const nested = Array.from(li.children).filter((c) => /^(ul|ol)$/i.test(c.tagName));
      const copy = li.cloneNode(true) as Element;
      copy.querySelectorAll("ul,ol").forEach((n) => n.remove());
      const line = `${"   ".repeat(depth)}${ordered ? `${i + 1}.` : "-"} ${clean(inline(copy))}`;
      return [line, ...nested.map((n) => list(n, depth + 1))].join("\n");
    })
    .join("\n");
}

/** Flattens the document into headings and Markdown paragraphs. */
function blocks(root: Element): { blocks: Block[]; images: number } {
  const out: Block[] = [];
  let images = 0;
  const walk = (parent: Element) => {
    Array.from(parent.children).forEach((el) => {
      const tag = el.tagName.toLowerCase();
      images += tag === "img" ? 1 : el.querySelectorAll("img").length;
      const h = /^h([1-6])$/.exec(tag);
      if (h) {
        const text = clean(el.textContent ?? "");
        if (text) out.push({ level: Number(h[1]), text, md: "" });
      } else if (tag === "p") {
        const md = clean(inline(el).replace(/ {2}\n/g, "\u0000")).replace(/\u0000/g, "  \n");
        if (md) out.push({ level: 0, text: "", md });
      } else if (tag === "ul" || tag === "ol") out.push({ level: 0, text: "", md: list(el) });
      else if (tag === "table") out.push({ level: 0, text: "", md: table(el) });
      else if (tag === "blockquote") out.push({ level: 0, text: "", md: `> ${clean(inline(el))}` });
      else if (tag === "pre") out.push({ level: 0, text: "", md: "```\n" + (el.textContent ?? "") + "\n```" });
      else if (tag === "hr") out.push({ level: 0, text: "", md: "---" });
      else if (tag === "img") return;
      else walk(el);
    });
  };
  walk(root);
  return { blocks: out, images };
}

/** Short lines that read like "Week 3: Speed" become headings when the file has none. */
function promoteTitles(list: Block[]): Block[] | null {
  const looks = (b: Block) => {
    if (b.level !== 0) return false;
    const text = b.md.replace(/\*\*/g, "").replace(/^#+\s*/, "").trim();
    return text.length <= 90 && !/[.!?؟]$/.test(text) && titleRank(text) !== null;
  };
  const hits = list.filter(looks);
  if (hits.length < 2) return null;
  return list.map((b) => {
    if (!looks(b) || b.level !== 0) return b;
    const text = b.md.replace(/\*\*/g, "").trim();
    return { level: titleRank(text) ?? 3, text, md: "" };
  });
}

const md = (bs: Block[]) =>
  bs
    .map((b) => (b.level === 0 ? b.md : `${"#".repeat(Math.min(b.level, 4))} ${b.text}`))
    .join("\n\n")
    .trim();

function lesson(title: string, body: Block[]): ImportedLesson {
  const text = md(body);
  return { title: title.slice(0, 200), body: text, words: wordCount(text) };
}

/** Cuts text with no titles into lessons of about `size` words, at paragraph breaks. */
function byLength(list: Block[], size: number, part: (n: number) => string): ImportedModule[] {
  const lessons: ImportedLesson[] = [];
  let cur: Block[] = [];
  let words = 0;
  const flush = () => {
    if (cur.length) lessons.push(lesson(part(lessons.length + 1), cur));
    cur = [];
    words = 0;
  };
  for (const b of list) {
    cur.push(b);
    words += wordCount(b.level === 0 ? b.md : b.text);
    if (words >= size) flush();
  }
  flush();
  return lessons.length ? [{ title: part(0), lessons }] : [];
}

export function detectLanguage(text: string): "en" | "ar" {
  const ar = (text.match(/[؀-ۿ]/g) ?? []).length;
  const latin = (text.match(/[A-Za-z]/g) ?? []).length;
  return ar > latin ? "ar" : "en";
}

/** Splits course HTML into modules and lessons. `fallbackTitle` names the module when the file has no top level. */
export function splitCourse(root: Element, fallbackTitle = "Course content", wordsPerLesson = 700): ImportPlan {
  const { blocks: raw, images } = blocks(root);
  const language = detectLanguage(root.textContent ?? "");
  const ar = language === "ar";
  const part = (n: number) => (n === 0 ? fallbackTitle : ar ? `الجزء ${n}` : `Part ${n}`);

  let list = raw;
  let method: ImportPlan["method"] = "headings";
  let levels = [...new Set(list.filter((b) => b.level > 0).map((b) => b.level))].sort();
  if (levels.length === 0) {
    const promoted = promoteTitles(list);
    if (!promoted) return { modules: byLength(list, wordsPerLesson, part), images, method: "length", language };
    list = promoted;
    method = "titles";
    levels = [...new Set(list.filter((b) => b.level > 0).map((b) => b.level))].sort();
  }

  // a single top heading used once is the document title, not a module
  // the first heading is the document's own title when it is the only one at its level, or names the course
  // while the other top headings are numbered parts ("Week 1", "Phase 2")
  const firstHead = list.find((b) => b.level > 0);
  if (firstHead && firstHead === list.find((b) => b.level === levels[0])) {
    const tops = list.filter((b) => b.level === levels[0]);
    const named = fallbackTitle.length > 2 && firstHead.text.toLowerCase().includes(fallbackTitle.toLowerCase());
    const othersNumbered = tops.length > 2 && titleRank(firstHead.text) === null && tops.slice(1).every((b) => titleRank(b.text) !== null);
    if ((tops.length === 1 && levels.length > 1 && titleRank(firstHead.text) === null) || (tops.length > 1 && (named || othersNumbered))) {
      list = list.filter((b) => b !== firstHead);
      levels = [...new Set(list.filter((b) => b.level > 0).map((b) => b.level))].sort();
    }
  }

  const modLevel = levels.length > 1 ? levels[0] : null;
  const lessonLevel = levels.length > 1 ? levels[1] : levels[0];
  const modules: ImportedModule[] = [];
  let mod: ImportedModule | null = null;
  let lessonTitle: string | null = null;
  let body: Block[] = [];
  let intro: Block[] = [];

  const ensureModule = () => {
    if (!mod) {
      mod = { title: fallbackTitle, lessons: [] };
      modules.push(mod);
    }
    return mod;
  };
  const flushLesson = () => {
    if (lessonTitle !== null) ensureModule().lessons.push(lesson(lessonTitle, body));
    else if (body.some((b) => b.level === 0)) intro.push(...body);
    lessonTitle = null;
    body = [];
  };
  const flushIntro = (title: string) => {
    if (intro.length) ensureModule().lessons.push(lesson(title, intro));
    intro = [];
  };

  for (const b of list) {
    if (modLevel !== null && b.level === modLevel) {
      flushLesson();
      if (mod) flushIntro(ar ? "مقدمة" : "Introduction");
      mod = { title: b.text.slice(0, 200), lessons: [] };
      // text before the first module (under the document title) joins the first module's introduction
      modules.push(mod);
    } else if (b.level === lessonLevel) {
      flushLesson();
      flushIntro(ar ? "مقدمة" : "Introduction");
      lessonTitle = b.text;
    } else if (b.level > 0 && b.level < lessonLevel) {
      flushLesson();
      lessonTitle = b.text;
    } else body.push(b);
  }
  flushLesson();
  flushIntro(ar ? "مقدمة" : "Introduction");

  // a lesson far longer than the rest is cut at its sub-headings or paragraphs, so students get even steps
  for (const m of modules) {
    m.lessons = m.lessons.flatMap((l) => (l.words > wordsPerLesson * 3 ? splitLong(l, wordsPerLesson, ar) : [l]));
  }
  return { modules: modules.filter((m) => m.lessons.length > 0), images, method, language };
}

function splitLong(l: ImportedLesson, size: number, ar: boolean): ImportedLesson[] {
  const paras = l.body.split(/\n{2,}/);
  const out: ImportedLesson[] = [];
  let cur: string[] = [];
  let words = 0;
  const flush = () => {
    if (!cur.length) return;
    const text = cur.join("\n\n");
    out.push({ title: `${l.title} (${ar ? "جزء" : "part"} ${out.length + 1})`, body: text, words: wordCount(text) });
    cur = [];
    words = 0;
  };
  for (const p of paras) {
    if (/^#{2,4} /.test(p) && words > size * 0.6) flush();
    cur.push(p);
    words += wordCount(p);
    if (words >= size * 1.5) flush();
  }
  flush();
  return out.length > 1 ? out : [l];
}

/** Checks a plan sent back by the admin's browser before anything is saved. */
export function sanitizePlan(input: unknown): ImportedModule[] | null {
  if (!Array.isArray(input) || input.length === 0 || input.length > 60) return null;
  const mods: ImportedModule[] = [];
  let total = 0;
  for (const m of input) {
    if (!m || typeof m !== "object") return null;
    const title = clean(String((m as { title?: unknown }).title ?? "")).slice(0, 200);
    const lessons = (m as { lessons?: unknown }).lessons;
    if (!title || !Array.isArray(lessons)) return null;
    const ls: ImportedLesson[] = [];
    for (const l of lessons) {
      if (!l || typeof l !== "object") return null;
      const lt = clean(String((l as { title?: unknown }).title ?? "")).slice(0, 200);
      const body = String((l as { body?: unknown }).body ?? "").slice(0, 200_000);
      if (!lt) return null;
      ls.push({ title: lt, body, words: wordCount(body) });
    }
    total += ls.length;
    if (ls.length) mods.push({ title, lessons: ls });
  }
  return total > 0 && total <= 600 ? mods : null;
}
