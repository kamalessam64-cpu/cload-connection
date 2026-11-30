import usda from "@/content/foods/usda-sr.json";
import common from "@/content/foods/common.json";

/** One food, with values per 100 g. Portions are household measures ("1 cup", "1 large") in grams. */
export type Food = {
  id: string;
  name: string;
  nameAr?: string;
  category: string;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  portions: { label: string; grams: number }[];
  /** Set for foods a coach added (local dishes, brands). */
  coachId?: number;
};

type Raw = { id: string; n: string; c: string; k: number; p: number; cb: number; f: number; fi: number; u?: [string, number][] };

const AR = common as Record<string, string>;
const LIB: Food[] = (usda as Raw[]).map((r) => ({
  id: r.id,
  name: r.n,
  nameAr: AR[r.id],
  category: r.c,
  kcal: r.k,
  protein: r.p,
  carbs: r.cb,
  fat: r.f,
  fiber: r.fi,
  portions: (r.u ?? []).map(([label, grams]) => ({ label, grams })),
}));
const BY_ID = new Map(LIB.map((f) => [f.id, f]));

export const foodCount = () => LIB.length;
export const libraryFood = (id: string): Food | undefined => BY_ID.get(id);

/** Arabic letters vary in everyday typing (أ/ا, ة/ه, ى/ي); compare them loosely. */
export const fold = (s: string) =>
  s
    .toLowerCase()
    .replace(/[ً-ْـ]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .trim();

/**
 * Every word must appear in the English or Arabic name. Coach foods and everyday foods come first,
 * then names that start with the query, then shorter (plainer) names.
 */
export function searchFoods(query: string, opts: { extra?: Food[]; limit?: number } = {}): Food[] {
  const words = fold(query).split(/[\s,]+/).filter(Boolean);
  const pool = [...(opts.extra ?? []), ...LIB];
  if (!words.length) return pool.filter((f) => f.coachId || f.nameAr).slice(0, opts.limit ?? 30);
  const q = words.join(" ");
  const scored = pool
    .map((f) => {
      const en = fold(f.name);
      const ar = f.nameAr ? fold(f.nameAr) : "";
      const hay = `${en} ${ar}`;
      if (!words.every((w) => hay.includes(w))) return null;
      const score = (f.coachId ? 0 : 4) + (f.nameAr ? 0 : 2) + (en.startsWith(q) || ar.startsWith(q) ? 0 : 1);
      return { f, score };
    })
    .filter((x): x is { f: Food; score: number } => x !== null);
  scored.sort((a, b) => a.score - b.score || a.f.name.length - b.f.name.length);
  return scored.slice(0, opts.limit ?? 30).map((x) => x.f);
}
