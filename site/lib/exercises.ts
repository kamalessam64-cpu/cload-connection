import library from "@/content/exercises/library.json";

/**
 * The exercise library: 1,324 exercises (names, body part, equipment, muscles, steps) from the MIT-licensed
 * exercises-dataset by Hasan Emir Yıldırım (see content/exercises/LICENSE-exercises-dataset.txt).
 * Text only: the dataset's animations belong to Gym visual and are not used. Each exercise can carry a demo
 * video or a licensed animation added by a coach.
 */

type Raw = { id: string; n: string; b: string; q: string; t: string; s: string[]; i: string[] };

export type Exercise = {
  id: string;
  name: string;
  bodyPart: string;
  equipment: string;
  target: string;
  secondary: string[];
  steps: string[];
  /** A coach's own demo video or licensed animation (link), if any. */
  media?: string;
  /** Set for exercises a coach created. */
  coachId?: number;
};

const LIB: Exercise[] = (library as Raw[]).map((r) => ({ id: r.id, name: r.n, bodyPart: r.b, equipment: r.q, target: r.t, secondary: r.s, steps: r.i }));
const BY_ID = new Map(LIB.map((e) => [e.id, e]));

export const BODY_PARTS = ["chest", "back", "shoulders", "upper arms", "lower arms", "upper legs", "lower legs", "waist", "cardio", "neck"] as const;
export const EQUIPMENT = [...new Set(LIB.map((e) => e.equipment))].sort();

/** Arabic words for body parts, equipment and muscles; exercise names stay in English, as coaches use them. */
export const AR: Record<string, string> = {
  chest: "الصدر", back: "الضهر", shoulders: "الكتف", "upper arms": "الدراع", "lower arms": "الساعد", "upper legs": "الفخذ", "lower legs": "السمانة",
  waist: "البطن والوسط", cardio: "كارديو", neck: "الرقبة",
  "body weight": "وزن الجسم", cable: "كابل", "leverage machine": "جهاز", assisted: "بمساعدة", "medicine ball": "كرة طبية", "stability ball": "كرة توازن",
  band: "أستيك", barbell: "بار", rope: "حبل", dumbbell: "دمبل", "ez barbell": "بار EZ", "sled machine": "جهاز سليد", kettlebell: "كيتل بل",
  "olympic barbell": "بار أولمبي", weighted: "بوزن إضافي", "bosu ball": "كرة بوسو", "resistance band": "أستيك مقاومة", roller: "رولر",
  "smith machine": "جهاز سميث", "wheel roller": "عجلة البطن", "trap bar": "بار سداسي", hammer: "مطرقة", tire: "كاوتش",
  abs: "عضلات البطن", quads: "الفخذ الأمامي", lats: "الظهر العريض", calves: "السمانة", pectorals: "الصدر", glutes: "المؤخرة", hamstrings: "الفخذ الخلفي",
  adductors: "الضامة", triceps: "التراي", "cardiovascular system": "القلب والدورة الدموية", spine: "أسفل الضهر", "upper back": "أعلى الضهر", biceps: "البايسبس",
  delts: "الكتف", forearms: "الساعد", traps: "الترابيس", "serratus anterior": "المنشارية", abductors: "الأباعد", "levator scapulae": "رافعة الكتف",
};

export const label = (word: string, lang: "en" | "ar") => (lang === "ar" ? AR[word] ?? word : word);

export function libraryExercise(id: string): Exercise | undefined {
  return BY_ID.get(id);
}

export function libraryCount(): number {
  return LIB.length;
}

/**
 * Searches the library (and any custom exercises passed in): every word must match the name, body part,
 * equipment or target muscle. Names that start with the query come first.
 */
export function searchExercises(query: string, opts: { bodyPart?: string; equipment?: string; extra?: Exercise[]; limit?: number } = {}): Exercise[] {
  const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const pool = [...(opts.extra ?? []), ...LIB];
  const hits = pool.filter((e) => {
    if (opts.bodyPart && e.bodyPart !== opts.bodyPart) return false;
    if (opts.equipment && e.equipment !== opts.equipment) return false;
    const hay = `${e.name} ${e.bodyPart} ${e.equipment} ${e.target} ${e.secondary.join(" ")}`;
    return words.every((w) => hay.includes(w));
  });
  const q = words.join(" ");
  hits.sort((a, b) => Number(!a.name.startsWith(q)) - Number(!b.name.startsWith(q)) || a.name.length - b.name.length);
  return hits.slice(0, opts.limit ?? 30);
}
