import { randomBytes } from "node:crypto";

/**
 * Peak Coaching rules: program structure, starter templates, intake answers and personal records.
 * Pure functions, so they are easy to test; storage lives in coaching-repo.ts.
 */

// ---------- programs ----------

export type ProgramItem = {
  key: string;
  exerciseId: string;
  sets: number;
  /** "8", "8-12" or "30s" for timed work */
  reps: string;
  /** kg, or empty to let the client choose */
  load: string;
  /** reps in reserve target, 0 to 5, or null */
  rir: number | null;
  /** rest in seconds */
  rest: number;
  tempo: string;
  notes: string;
  /** exercises with the same letter form a superset */
  group: string;
};

export type ProgramDay = { key: string; name: string; items: ProgramItem[] };

export const LIMITS = { days: 7, items: 15, sets: 10 } as const;

const s = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max);
const int = (v: unknown, min: number, max: number, fallback: number) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};
const key = (v: unknown, fallback: string) => (/^[a-z0-9-]{1,24}$/i.test(String(v ?? "")) ? String(v) : fallback);

/** Cleans a program sent by the builder. Unknown exercises are dropped (isKnown checks library and custom ids). */
export function parseDays(raw: unknown, isKnown: (exerciseId: string) => boolean): ProgramDay[] {
  const days = Array.isArray(raw) ? raw.slice(0, LIMITS.days) : [];
  const seen = new Set<string>();
  return days.map((d, di) => {
    const day = (d ?? {}) as Record<string, unknown>;
    let dk = key(day.key, `d${di + 1}`);
    if (seen.has(dk)) dk = `d${di + 1}-${seen.size}`;
    seen.add(dk);
    const items = (Array.isArray(day.items) ? day.items : [])
      .slice(0, LIMITS.items)
      .map((it, ii) => {
        const r = (it ?? {}) as Record<string, unknown>;
        const exerciseId = s(r.exerciseId, 20);
        if (!isKnown(exerciseId)) return null;
        const rir = r.rir === null || r.rir === "" || r.rir === undefined ? null : int(r.rir, 0, 5, 2);
        const reps = s(r.reps, 12) || "10";
        return {
          key: key(r.key, `${dk}-i${ii + 1}`),
          exerciseId,
          sets: int(r.sets, 1, LIMITS.sets, 3),
          reps: /^\d{1,3}(-\d{1,3})?s?$/.test(reps) ? reps : "10",
          load: /^\d{0,4}(\.\d{1,2})?$/.test(s(r.load, 8)) ? s(r.load, 8) : "",
          rir,
          rest: int(r.rest, 0, 600, 90),
          tempo: /^[0-9xX/-]{0,9}$/.test(s(r.tempo, 9)) ? s(r.tempo, 9) : "",
          notes: s(r.notes, 200),
          group: /^[A-F]$/.test(s(r.group, 1).toUpperCase()) ? s(r.group, 1).toUpperCase() : "",
        } satisfies ProgramItem;
      })
      .filter((x): x is ProgramItem => x !== null);
    return { key: dk, name: s(day.name, 40) || `Day ${di + 1}`, items };
  });
}

/** "8-12" → the top of the range, "8" → 8, "30s" → 30. Used as the planned target for a set. */
export function targetReps(reps: string): number {
  const m = /(\d+)(?:-(\d+))?/.exec(reps);
  return m ? Number(m[2] ?? m[1]) : 10;
}

// ---------- starter templates (Peak's own; exercise ids from the library) ----------

type T = [exerciseId: string, sets: number, reps: string, rest: number];
const day = (name: string, list: T[]) => ({ name, items: list.map(([exerciseId, sets, reps, rest]) => ({ exerciseId, sets, reps, rest })) });

export const TEMPLATES = {
  "full-body-3": {
    name: { en: "Full body, 3 days", ar: "الجسم كله، 3 أيام" },
    days: [
      day("Full body A", [["0043", 3, "6-8", 150], ["0025", 3, "6-8", 150], ["0027", 3, "8-10", 120], ["0085", 3, "8-10", 120], ["0334", 2, "12-15", 60], ["0276", 2, "10", 45]]),
      day("Full body B", [["0032", 3, "5", 180], ["0405", 3, "8-10", 120], ["0652", 3, "6-10", 120], ["0336", 2, "10", 90], ["0201", 2, "12-15", 60], ["0031", 2, "10-12", 60]]),
      day("Full body C", [["0042", 3, "6-8", 150], ["0314", 3, "8-10", 120], ["0861", 3, "10-12", 90], ["1409", 3, "10-12", 90], ["0417", 3, "12-15", 60], ["0464", 2, "10", 45]]),
    ],
  },
  "upper-lower-4": {
    name: { en: "Upper / lower, 4 days", ar: "علوي / سفلي، 4 أيام" },
    days: [
      day("Upper A", [["0025", 4, "6-8", 150], ["0027", 4, "8-10", 120], ["0405", 3, "8-10", 90], ["2330", 3, "10-12", 90], ["0031", 2, "10-12", 60], ["0201", 2, "12-15", 60]]),
      day("Lower A", [["0043", 4, "6-8", 180], ["0085", 3, "8-10", 120], ["0585", 3, "12-15", 60], ["0586", 3, "12-15", 60], ["0417", 3, "12-15", 60]]),
      day("Upper B", [["0314", 4, "8-10", 120], ["0861", 4, "10-12", 90], ["0334", 3, "12-15", 60], ["0652", 3, "6-10", 120], ["0447", 2, "10-12", 60]]),
      day("Lower B", [["0032", 3, "5", 180], ["0336", 3, "10", 90], ["1409", 3, "10-12", 90], ["0594", 3, "12-15", 60], ["0276", 3, "10", 45]]),
    ],
  },
  "push-pull-legs": {
    name: { en: "Push / pull / legs", ar: "دفع / سحب / رجلين" },
    days: [
      day("Push", [["0025", 4, "6-8", 150], ["0314", 3, "8-10", 120], ["0405", 3, "8-10", 90], ["0334", 3, "12-15", 60], ["0201", 3, "12-15", 60]]),
      day("Pull", [["0652", 4, "6-10", 120], ["0027", 3, "8-10", 120], ["0861", 3, "10-12", 90], ["0203", 3, "12-15", 60], ["0031", 3, "10-12", 60]]),
      day("Legs", [["0043", 4, "6-8", 180], ["0085", 3, "8-10", 120], ["0585", 3, "12-15", 60], ["0586", 3, "12-15", 60], ["0417", 4, "12-15", 60]]),
    ],
  },
  "five-by-five": {
    name: { en: "5×5 strength", ar: "5×5 قوة" },
    days: [
      day("Workout A", [["0043", 5, "5", 180], ["0025", 5, "5", 180], ["0027", 5, "5", 150]]),
      day("Workout B", [["0043", 5, "5", 180], ["1457", 5, "5", 180], ["0032", 1, "5", 240]]),
    ],
  },
} as const;

export type TemplateId = keyof typeof TEMPLATES;

/** A template as editable program days with fresh keys. */
export function templateDays(id: TemplateId): ProgramDay[] {
  return TEMPLATES[id].days.map((d, di) => ({
    key: `d${di + 1}`,
    name: d.name,
    items: d.items.map((it, ii) => ({ key: `d${di + 1}-i${ii + 1}`, exerciseId: it.exerciseId, sets: it.sets, reps: it.reps, load: "", rir: 2, rest: it.rest, tempo: "", notes: "", group: "" })),
  }));
}

// ---------- workout logs ----------

export type LoggedSet = { itemKey: string; exerciseId: string; set: number; reps: number; load: number; rir: number | null; done: boolean };

/** Cleans the sets a client sends when finishing a workout. Only sets marked done are kept. */
export function parseSets(raw: unknown, day: ProgramDay): LoggedSet[] {
  const items = new Map(day.items.map((i) => [i.key, i]));
  const out: LoggedSet[] = [];
  for (const r of Array.isArray(raw) ? raw.slice(0, 200) : []) {
    const x = (r ?? {}) as Record<string, unknown>;
    const item = items.get(String(x.itemKey));
    if (!item || !x.done) continue;
    const set = int(x.set, 1, LIMITS.sets, 1);
    if (set > item.sets) continue;
    const reps = int(x.reps, 0, 999, 0);
    const load = Math.min(1000, Math.max(0, Math.round(Number(x.load) * 4) / 4 || 0));
    const rir = x.rir === null || x.rir === "" || x.rir === undefined ? null : int(x.rir, 0, 5, 2);
    if (reps === 0) continue;
    out.push({ itemKey: item.key, exerciseId: item.exerciseId, set, reps, load, rir, done: true });
  }
  return out;
}

/** Estimated one-rep max (Epley). Bodyweight sets (no load) have none. */
export const e1rm = (load: number, reps: number) => (load > 0 ? Math.round(load * (1 + reps / 30) * 10) / 10 : 0);

export type Record_ = { exerciseId: string; kind: "load" | "e1rm" | "reps"; value: number; previous: number };

/**
 * New personal records in a workout, compared with all earlier sets of the same exercises:
 * heaviest load, best estimated 1RM, or (for bodyweight work) most reps.
 */
export function findRecords(now: LoggedSet[], history: LoggedSet[]): Record_[] {
  const best = (sets: LoggedSet[], f: (s: LoggedSet) => number) => sets.reduce((m, s) => Math.max(m, f(s)), 0);
  const out: Record_[] = [];
  for (const id of new Set(now.map((s) => s.exerciseId))) {
    const cur = now.filter((s) => s.exerciseId === id);
    const old = history.filter((s) => s.exerciseId === id);
    if (old.length === 0) continue; // a first session sets the baseline, it is not a record
    const loaded = cur.some((s) => s.load > 0);
    const checks: [Record_["kind"], (s: LoggedSet) => number][] = loaded
      ? [["load", (s) => s.load], ["e1rm", (s) => e1rm(s.load, s.reps)]]
      : [["reps", (s) => s.reps]];
    for (const [kind, f] of checks) {
      const v = best(cur, f);
      const p = best(old, f);
      if (v > p) out.push({ exerciseId: id, kind, value: v, previous: p });
    }
  }
  return out;
}

/** What to pre-fill for each set: the same set from the last time this exercise was done. */
export function lastValues(history: { finishedAt: string; sets: LoggedSet[] }[], exerciseId: string): { reps: number; load: number }[] {
  const last = [...history].sort((a, b) => b.finishedAt.localeCompare(a.finishedAt)).find((w) => w.sets.some((s) => s.exerciseId === exerciseId));
  if (!last) return [];
  return last.sets.filter((s) => s.exerciseId === exerciseId).sort((a, b) => a.set - b.set).map((s) => ({ reps: s.reps, load: s.load }));
}

// ---------- intake ----------

export const GOALS = ["fat-loss", "muscle", "strength", "performance", "health", "return"] as const;
export const LEVELS = ["new", "under-1", "1-3", "3-plus"] as const;
export const KIT = ["gym", "dumbbells", "bands", "bodyweight"] as const;
/** Plain-language health screening. Any "yes" asks the client to check with a doctor first and flags it to the coach. */
export const HEALTH_QUESTIONS = ["heart", "chestPain", "dizzy", "bloodPressure", "joints", "pregnant", "other"] as const;

export type Intake = {
  goal: (typeof GOALS)[number];
  goalDetails: string;
  level: (typeof LEVELS)[number];
  daysPerWeek: number;
  minutes: number;
  kit: (typeof KIT)[number][];
  age?: number;
  heightCm?: number;
  weightKg?: number;
  sport: string;
  injuries: string;
  health: Record<(typeof HEALTH_QUESTIONS)[number], boolean>;
  notes: string;
};

export function checkIntake(get: (k: string) => unknown, getAll: (k: string) => unknown[]): { ok: true; data: Intake; healthFlag: boolean } | { ok: false; errors: string[] } {
  const errors: string[] = [];
  const goal = String(get("goal") ?? "");
  const level = String(get("level") ?? "");
  if (!(GOALS as readonly string[]).includes(goal)) errors.push("goal");
  if (!(LEVELS as readonly string[]).includes(level)) errors.push("level");
  const opt = (k: string, min: number, max: number) => {
    const v = String(get(k) ?? "").trim();
    if (!v) return undefined;
    const n = Number(v);
    if (!Number.isFinite(n) || n < min || n > max) {
      errors.push(k);
      return undefined;
    }
    return Math.round(n);
  };
  const age = opt("age", 12, 100);
  const heightCm = opt("heightCm", 100, 250);
  const weightKg = opt("weightKg", 30, 300);
  const health = Object.fromEntries(HEALTH_QUESTIONS.map((q) => [q, get(`health_${q}`) === "yes"])) as Intake["health"];
  if (HEALTH_QUESTIONS.some((q) => !["yes", "no"].includes(String(get(`health_${q}`) ?? "")))) errors.push("health");
  if (!get("consent")) errors.push("consent");
  if (errors.length) return { ok: false, errors };
  const kit = getAll("kit").map(String).filter((k): k is Intake["kit"][number] => (KIT as readonly string[]).includes(k));
  return {
    ok: true,
    data: {
      goal: goal as Intake["goal"],
      goalDetails: s(get("goalDetails"), 500),
      level: level as Intake["level"],
      daysPerWeek: int(get("daysPerWeek"), 1, 7, 3),
      minutes: int(get("minutes"), 15, 180, 60),
      kit: kit.length ? kit : ["bodyweight"],
      age,
      heightCm,
      weightKg,
      sport: s(get("sport"), 120),
      injuries: s(get("injuries"), 1000),
      health,
      notes: s(get("notes"), 1000),
    },
    healthFlag: Object.values(health).some(Boolean),
  };
}

// ---------- invites ----------

/** A short private code for a coach's invite link. */
export function inviteCode(): string {
  const alphabet = "abcdefghjkmnpqrstuvwxyz23456789";
  return [...randomBytes(10)].map((b) => alphabet[b % alphabet.length]).join("");
}

// ---------- load suggestions ----------

/** The sets of an exercise from the most recent workout that included it. */
export function lastSessionSets(history: { finishedAt: string; sets: LoggedSet[] }[], exerciseId: string): LoggedSet[] {
  const last = [...history].sort((a, b) => b.finishedAt.localeCompare(a.finishedAt)).find((w) => w.sets.some((s) => s.exerciseId === exerciseId));
  return last ? last.sets.filter((s) => s.exerciseId === exerciseId).sort((a, b) => a.set - b.set) : [];
}

/** Rep range of a target: "8-12" -> 8..12, "10" -> 10..10. Timed work ("30s") has none. */
export function repRange(reps: string): { low: number; high: number } | null {
  const m = /^\s*(\d{1,3})\s*(?:[-–]\s*(\d{1,3}))?\s*$/.exec(reps);
  if (!m) return null;
  const a = Number(m[1]);
  const b = m[2] ? Number(m[2]) : a;
  return { low: Math.min(a, b), high: Math.max(a, b) };
}

export type LoadSuggestion = { load: number; change: number; reason: "up" | "same" | "down" };

/**
 * Double progression, the way most coaches run it: keep the weight until every set reaches the top of the
 * rep range without going past the target effort, then add a small step. If most sets fall clearly short
 * of the range, step back about 5%. Weight steps: 5 kg for leg lifts, 2 kg for dumbbells, otherwise 2.5 kg.
 * Bodyweight and timed work get no suggestion.
 */
export function suggestLoad(item: Pick<ProgramItem, "sets" | "reps" | "rir">, last: LoggedSet[], ex: { bodyPart?: string; equipment?: string } = {}): LoadSuggestion | null {
  const range = repRange(item.reps);
  const loaded = last.filter((s) => s.load > 0);
  if (!range || loaded.length === 0) return null;
  const top = Math.max(...loaded.map((s) => s.load));
  const working = loaded.filter((s) => s.load === top);
  const dumbbell = /dumbbell|kettlebell/.test(ex.equipment ?? "");
  const step = dumbbell ? 2 : /legs/.test(ex.bodyPart ?? "") ? 5 : 2.5;
  // smallest real jump: 1 kg on dumbbells, 2.5 kg on a bar (two 1.25 kg plates)
  const round = (n: number) => Math.round(n / (dumbbell ? 1 : 2.5)) * (dumbbell ? 1 : 2.5);

  const allSets = working.length >= item.sets;
  const allTop = working.every((s) => s.reps >= range.high);
  const rirs = working.map((s) => s.rir).filter((r): r is number => r !== null);
  // effort check: if the client reported less in reserve than planned, the weight is already hard enough
  const tooHard = item.rir !== null && rirs.length > 0 && rirs.reduce((a, b) => a + b, 0) / rirs.length < item.rir - 0.5;
  if (allSets && allTop && !tooHard) return { load: top + step, change: step, reason: "up" };

  const short = working.filter((s) => s.reps < range.low - 1).length;
  if (short > working.length / 2) {
    const load = Math.max(0, round(top * 0.95));
    return load < top ? { load, change: Math.round((load - top) * 100) / 100, reason: "down" } : { load: top, change: 0, reason: "same" };
  }
  return { load: top, change: 0, reason: "same" };
}
