type Bi = { ar: string; en: string };

export const QUESTION_TYPES = ["single", "multiple", "truefalse", "short", "numeric", "ordering", "matching", "essay"] as const;
export type QuestionType = (typeof QUESTION_TYPES)[number];

export type ExamOption = { id: string; text: Bi };
export type MatchPair = { id: string; left: Bi; right: Bi };

export type ExamQuestion = {
  id: string;
  type: QuestionType;
  text: Bi;
  points: number;
  /** single, multiple, truefalse: choices. ordering: items in the correct order. */
  options?: ExamOption[];
  /** single, multiple, truefalse: ids of the right options. */
  correct?: string[];
  /** short: accepted answers, compared after normalizeText. */
  accepted?: string[];
  /** numeric */
  answer?: number;
  tolerance?: number;
  /** matching: each left goes with its own right. */
  pairs?: MatchPair[];
  /** essay: notes for the person grading. Never shown to students. */
  guidance?: Bi;
  /** Time limit for this question. Defaults by type when missing. */
  seconds?: number;
};

export type Exam = { passMark: number; maxAttempts: number | null; questions: ExamQuestion[] };

export type PublicQuestion = {
  id: string;
  type: QuestionType;
  text: Bi;
  points: number;
  seconds: number;
  options?: ExamOption[];
  items?: ExamOption[];
  lefts?: { id: string; text: Bi }[];
  rights?: { id: string; text: Bi }[];
};

/** What the student's browser receives: questions and choices, never the answers. */
export type PublicExam = { passMark: number; maxAttempts: number | null; questions: PublicQuestion[] };

export type Answer = string | string[] | Record<string, string>;
export type Answers = Record<string, Answer | undefined>;

export type QuestionResult = { questionId: string; status: "correct" | "partial" | "wrong" | "pending"; earned: number; points: number; correct: boolean };

export type ExamResult = { score: number; total: number; percent: number; passed: boolean; needsReview: boolean; results: QuestionResult[] };

// ---------- timing ----------

/** Suitable reading-and-answering time per question type, in seconds. */
export const DEFAULT_SECONDS: Record<QuestionType, number> = {
  single: 30,
  multiple: 45,
  truefalse: 20,
  short: 60,
  numeric: 60,
  ordering: 60,
  matching: 90,
  essay: 300,
};
export const MIN_SECONDS = 10;
export const MAX_SECONDS = 1800;

export function secondsFor(q: { type: QuestionType; seconds?: number }): number {
  return q.seconds ?? DEFAULT_SECONDS[q.type];
}

/** Total time the exam may take: every question's limit added up. */
export function examSeconds(exam: Exam): number {
  return exam.questions.reduce((s, q) => s + secondsFor(q), 0);
}

// ---------- helpers ----------

/** Lower-case, trimmed, single-spaced, without punctuation, Arabic diacritics or letter-shape variants. */
export function normalizeText(s: string): string {
  return String(s ?? "")
    .toLowerCase()
    .replace(/[ً-ْٰـ]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function toNumber(v: unknown): number | null {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v !== "string") return null;
  const s = v.trim().replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(",", ".");
  if (!/^-?\d+(\.\d+)?$/.test(s)) return null;
  return Number(s);
}

const asList = (a: Answer | undefined) => (Array.isArray(a) ? a.map(String) : typeof a === "string" && a ? [a] : []);
const asMap = (a: Answer | undefined) => (a && typeof a === "object" && !Array.isArray(a) ? (a as Record<string, string>) : {});

function seededShuffle<T>(list: T[], seed: string): T[] {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0;
    const j = h % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Shuffles so the shown order never equals the answer order. */
function shuffleAway<T extends { id: string }>(list: T[], seed: string): T[] {
  const s = seededShuffle(list, seed);
  if (list.length > 1 && s.every((x, i) => x.id === list[i].id)) return [...s.slice(1), s[0]];
  return s;
}

// ---------- grading ----------

function gradeOne(q: ExamQuestion, a: Answer | undefined, manual: number | undefined): QuestionResult {
  const base = { questionId: q.id, points: q.points };
  const done = (fraction: number): QuestionResult => {
    const earned = Math.round(q.points * fraction * 100) / 100;
    const status = fraction >= 1 ? "correct" : fraction > 0 ? "partial" : "wrong";
    return { ...base, earned, status, correct: status === "correct" };
  };

  switch (q.type) {
    case "single":
    case "truefalse": {
      const pick = asList(a)[0];
      return done(pick !== undefined && (q.correct ?? []).includes(pick) ? 1 : 0);
    }
    case "multiple": {
      const got = new Set(asList(a));
      const want = new Set(q.correct ?? []);
      return done(got.size === want.size && [...want].every((x) => got.has(x)) ? 1 : 0);
    }
    case "short": {
      const given = normalizeText(typeof a === "string" ? a : "");
      return done(given !== "" && (q.accepted ?? []).some((x) => normalizeText(x) === given) ? 1 : 0);
    }
    case "numeric": {
      const n = toNumber(a);
      return done(n !== null && q.answer !== undefined && Math.abs(n - q.answer) <= (q.tolerance ?? 0) + 1e-9 ? 1 : 0);
    }
    case "ordering": {
      const got = asList(a);
      const want = (q.options ?? []).map((o) => o.id);
      return done(got.length === want.length && got.every((x, i) => x === want[i]) ? 1 : 0);
    }
    case "matching": {
      const map = asMap(a);
      const pairs = q.pairs ?? [];
      const right = pairs.filter((p) => map[p.id] === p.id).length;
      return done(pairs.length ? right / pairs.length : 0);
    }
    case "essay": {
      const written = typeof a === "string" && a.trim().length > 0;
      if (!written) return done(0);
      if (manual === undefined) return { ...base, earned: 0, status: "pending", correct: false };
      const earned = Math.max(0, Math.min(q.points, manual));
      return { ...base, earned, status: earned >= q.points ? "correct" : earned > 0 ? "partial" : "wrong", correct: earned >= q.points };
    }
  }
}

/**
 * Grades an attempt. Essays stay "pending" until the admin gives them points through `manual`;
 * while anything is pending the attempt cannot pass.
 */
export function gradeExam(exam: Exam, answers: Answers, manual: Record<string, number> = {}): ExamResult {
  const results = exam.questions.map((q) => gradeOne(q, answers[q.id], manual[q.id]));
  const total = exam.questions.reduce((s, q) => s + q.points, 0);
  const score = Math.round(results.reduce((s, r) => s + r.earned, 0) * 100) / 100;
  const percent = total === 0 ? 0 : Math.round((score / total) * 100);
  const needsReview = results.some((r) => r.status === "pending");
  return { score, total, percent, passed: !needsReview && percent >= exam.passMark, needsReview, results };
}

export function publicExam(exam: Exam): PublicExam {
  return {
    passMark: exam.passMark,
    maxAttempts: exam.maxAttempts,
    questions: exam.questions.map((q) => {
      const base = { id: q.id, type: q.type, text: q.text, points: q.points, seconds: secondsFor(q) };
      switch (q.type) {
        case "single":
        case "multiple":
        case "truefalse":
          return { ...base, options: q.options };
        case "ordering":
          return { ...base, items: shuffleAway(q.options ?? [], q.id) };
        case "matching":
          return {
            ...base,
            lefts: (q.pairs ?? []).map((p) => ({ id: p.id, text: p.left })),
            rights: shuffleAway((q.pairs ?? []).map((p) => ({ id: p.id, text: p.right })), q.id),
          };
        default:
          return base;
      }
    }),
  };
}

// ---------- parsing admin input ----------

const clean = (v: unknown) => (typeof v === "string" ? v.trim().slice(0, 2000) : "");

function bi(v: unknown): Bi {
  const o = (v ?? {}) as Record<string, unknown>;
  const en = clean(o.en);
  const ar = clean(o.ar);
  return { en: en || ar, ar: ar || en };
}

function options(raw: unknown): ExamOption[] {
  const out: ExamOption[] = [];
  for (const [i, o] of (Array.isArray(raw) ? raw : []).entries()) {
    const oo = o as Record<string, unknown>;
    const t = bi(oo.text);
    if (t.en) out.push({ id: clean(oo.id) || `o${i + 1}`, text: t });
  }
  return out;
}

const TF: ExamOption[] = [
  { id: "true", text: { en: "True", ar: "صح" } },
  { id: "false", text: { en: "False", ar: "خطأ" } },
];

function parseQuestion(raw: Record<string, unknown>, index: number): ExamQuestion | null {
  const text = bi(raw.text);
  if (!text.en) return null;
  const type = (QUESTION_TYPES as readonly string[]).includes(String(raw.type)) ? (raw.type as QuestionType) : "single";
  const points = Math.min(100, Math.max(1, Math.round(Number(raw.points) || 1)));
  const id = clean(raw.id) || `q${index + 1}`;
  const wanted = Math.round(Number(raw.seconds));
  const seconds = Number.isFinite(wanted) && wanted > 0 ? Math.min(MAX_SECONDS, Math.max(MIN_SECONDS, wanted)) : DEFAULT_SECONDS[type];
  const base = { id, type, text, points, seconds };
  const correctList = (Array.isArray(raw.correct) ? raw.correct : raw.correct ? [raw.correct] : []).map((x) => clean(x)).filter(Boolean);

  switch (type) {
    case "single":
    case "multiple": {
      const opts = options(raw.options);
      const correct = [...new Set(correctList.filter((c) => opts.some((o) => o.id === c)))];
      if (opts.length < 2) return null;
      if (type === "single" && correct.length !== 1) return null;
      if (type === "multiple" && correct.length < 1) return null;
      return { ...base, options: opts, correct };
    }
    case "truefalse": {
      const c = correctList[0];
      if (c !== "true" && c !== "false") return null;
      return { ...base, options: TF, correct: [c] };
    }
    case "short": {
      const accepted = (Array.isArray(raw.accepted) ? raw.accepted : []).map((x) => clean(x)).filter(Boolean).slice(0, 20);
      return accepted.length ? { ...base, accepted } : null;
    }
    case "numeric": {
      const answer = toNumber(typeof raw.answer === "number" ? raw.answer : String(raw.answer ?? ""));
      if (answer === null) return null;
      const tolerance = Math.max(0, toNumber(typeof raw.tolerance === "number" ? raw.tolerance : String(raw.tolerance ?? "0")) ?? 0);
      return { ...base, answer, tolerance };
    }
    case "ordering": {
      const opts = options(raw.options);
      return opts.length >= 2 ? { ...base, options: opts } : null;
    }
    case "matching": {
      const pairs: MatchPair[] = [];
      for (const [i, p] of (Array.isArray(raw.pairs) ? raw.pairs : []).entries()) {
        const pp = p as Record<string, unknown>;
        const left = bi(pp.left);
        const right = bi(pp.right);
        if (left.en && right.en) pairs.push({ id: clean(pp.id) || `p${i + 1}`, left, right });
      }
      return pairs.length >= 2 ? { ...base, pairs } : null;
    }
    case "essay": {
      const guidance = bi(raw.guidance);
      return { ...base, ...(guidance.en ? { guidance } : {}) };
    }
  }
}

/**
 * Turns what the admin editor sends into a safe exam. Broken questions are dropped.
 * Returns null when nothing usable is left. Older exams without a type load as single choice.
 */
export function parseExam(raw: string | null | undefined): Exam | null {
  if (!raw) return null;
  let data: Record<string, unknown>;
  try {
    data = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return null;
  }
  const passMark = Math.min(100, Math.max(1, Math.round(Number(data.passMark) || 70)));
  const attempts = Math.round(Number(data.maxAttempts) || 0);
  const questions: ExamQuestion[] = [];
  const seen = new Set<string>();
  for (const [i, q] of (Array.isArray(data.questions) ? data.questions : []).entries()) {
    const parsed = parseQuestion((q ?? {}) as Record<string, unknown>, i);
    if (parsed && !seen.has(parsed.id)) {
      seen.add(parsed.id);
      questions.push(parsed);
    }
  }
  if (questions.length === 0) return null;
  return { passMark, maxAttempts: attempts > 0 ? attempts : null, questions };
}

// ---------- helpers for the exam screen ----------

/** Whether a student has given an answer the grader can work with. */
export function isAnswered(q: { type: QuestionType; lefts?: { id: string }[]; pairs?: { id: string }[] }, a: Answer | undefined): boolean {
  switch (q.type) {
    case "multiple":
    case "ordering":
      return Array.isArray(a) && a.length > 0;
    case "matching": {
      const ids = (q.lefts ?? q.pairs ?? []).map((x) => x.id);
      const map = asMap(a);
      return ids.length > 0 && ids.every((id) => Boolean(map[id]));
    }
    default:
      return typeof a === "string" && a.trim().length > 0;
  }
}

export type Reveal = { options?: string[]; text?: string; order?: string[]; pairs?: Record<string, string> };

/** The right answer, in a shape the exam screen can show next to the student's answer. */
export function revealFor(q: ExamQuestion): Reveal | undefined {
  switch (q.type) {
    case "single":
    case "multiple":
    case "truefalse":
      return { options: q.correct ?? [] };
    case "short":
      return { text: (q.accepted ?? [])[0] };
    case "numeric":
      return { text: q.tolerance ? `${q.answer} ± ${q.tolerance}` : String(q.answer) };
    case "ordering":
      return { order: (q.options ?? []).map((o) => o.id) };
    case "matching":
      return { pairs: Object.fromEntries((q.pairs ?? []).map((p) => [p.id, p.id])) };
    default:
      return undefined;
  }
}
