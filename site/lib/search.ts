import { normalizeText } from "./exam";

export type SearchKind = "course" | "article" | "event" | "branch" | "page";

export type SearchEntry = {
  kind: SearchKind;
  href: string;
  title: string;
  summary: string;
  /** Extra words that should find this entry (the other language, topics, places). */
  keywords?: string;
  image?: string;
  date?: string;
};

/**
 * Every word of the query must appear somewhere in the entry (Arabic letter forms and case are ignored).
 * Matches in the title rank above matches only in the summary or keywords.
 */
export function search(entries: SearchEntry[], query: string, limit = 40): SearchEntry[] {
  const words = normalizeText(query).split(" ").filter((w) => w.length > 0);
  if (words.length === 0) return [];
  const scored: { e: SearchEntry; score: number; i: number }[] = [];
  entries.forEach((e, i) => {
    const title = normalizeText(e.title);
    const all = `${title} ${normalizeText(e.summary)} ${normalizeText(e.keywords ?? "")}`;
    if (!words.every((w) => all.includes(w))) return;
    let score = 0;
    for (const w of words) {
      if (title.includes(w)) score += 3;
      if (title.startsWith(w)) score += 2;
      score += 1;
    }
    scored.push({ e, score, i });
  });
  return scored
    .sort((a, b) => b.score - a.score || a.i - b.i)
    .slice(0, limit)
    .map((s) => s.e);
}
