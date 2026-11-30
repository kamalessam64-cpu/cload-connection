import { describe, expect, it } from "vitest";
import { cleanPercent, coursePricing } from "@/lib/pricing";

describe("course pricing", () => {
  it("free wins over any price or discount", () => {
    expect(coursePricing({ free: true, priceEgp: 3600, discountPercent: 20 })).toEqual({ kind: "free" });
  });

  it("no price means nothing to show", () => {
    expect(coursePricing({ free: false })).toEqual({ kind: "none" });
  });

  it("applies a percentage discount and rounds to whole pounds", () => {
    expect(coursePricing({ free: false, priceEgp: 3600, discountPercent: 25 })).toEqual({ kind: "discount", price: 2700, was: 3600, percent: 25, endsOn: undefined });
    expect(coursePricing({ free: false, priceEgp: 999, discountPercent: 33 })).toMatchObject({ price: 669 });
  });

  it("keeps the discount through its last day, then shows the full price", () => {
    const c = { free: false, priceEgp: 1000, discountPercent: 10, discountEnds: "2026-11-01" };
    expect(coursePricing(c, "2026-11-01")).toMatchObject({ kind: "discount", price: 900 });
    expect(coursePricing(c, "2026-11-02")).toEqual({ kind: "full", price: 1000 });
  });

  it("ignores discounts outside 1 to 99 percent", () => {
    expect(coursePricing({ free: false, priceEgp: 1000, discountPercent: 0 })).toEqual({ kind: "full", price: 1000 });
    expect(coursePricing({ free: false, priceEgp: 1000, discountPercent: 100 })).toEqual({ kind: "full", price: 1000 });
    expect(cleanPercent("15")).toBe(15);
    expect(cleanPercent("abc")).toBeUndefined();
  });
});
