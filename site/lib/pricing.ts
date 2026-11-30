/** The price a visitor actually pays, with an optional percentage discount that can end on a date. */
export type PriceInput = { free: boolean; priceEgp?: number; discountPercent?: number; discountEnds?: string };

export type Pricing =
  | { kind: "free" }
  | { kind: "none" }
  | { kind: "full"; price: number }
  | { kind: "discount"; price: number; was: number; percent: number; endsOn?: string };

export const MIN_DISCOUNT = 1;
export const MAX_DISCOUNT = 99;

/** A whole percentage between 1 and 99, or undefined when there is no valid discount. */
export function cleanPercent(v: unknown): number | undefined {
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n >= MIN_DISCOUNT && n <= MAX_DISCOUNT ? n : undefined;
}

/** today is YYYY-MM-DD; a discount ending today still applies today. */
export function coursePricing(c: PriceInput, today = new Date().toISOString().slice(0, 10)): Pricing {
  if (c.free) return { kind: "free" };
  if (!c.priceEgp || c.priceEgp <= 0) return { kind: "none" };
  const percent = cleanPercent(c.discountPercent);
  const ended = c.discountEnds ? today > c.discountEnds : false;
  if (!percent || ended) return { kind: "full", price: c.priceEgp };
  return { kind: "discount", price: Math.round((c.priceEgp * (100 - percent)) / 100), was: c.priceEgp, percent, endsOn: c.discountEnds };
}
