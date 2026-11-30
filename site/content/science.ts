type Bi = { ar: string; en: string };

export type ScienceEntry = {
  principle: Bi;
  mechanism: Bi;
  source?: { citation: string; url?: string };
};

// TODO(content): add principles with real citations supplied or approved by the owner.
// Entries without a `source` are hidden in production.
export const science: ScienceEntry[] = [];

export function visibleScience(isProduction: boolean): ScienceEntry[] {
  return isProduction ? science.filter((e) => e.source) : science;
}
