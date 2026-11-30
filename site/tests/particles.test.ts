import { test, expect } from "vitest";
import { buildPeakPoints, PARTICLE_COLORS } from "@/lib/particles";

test("buildPeakPoints is deterministic and sized", () => {
  const a = buildPeakPoints(500, 1);
  const b = buildPeakPoints(500, 1);
  expect(a).toHaveLength(500);
  expect(a).toEqual(b);
});

test("points stay in unit square and use only allowed colors (never red)", () => {
  for (const p of buildPeakPoints(500, 7)) {
    expect(p.x).toBeGreaterThanOrEqual(0);
    expect(p.x).toBeLessThanOrEqual(1);
    expect(p.y).toBeGreaterThanOrEqual(0);
    expect(p.y).toBeLessThanOrEqual(1);
    expect(PARTICLE_COLORS).toContain(p.color);
  }
  expect(PARTICLE_COLORS.join(" ").toUpperCase()).not.toContain("#FF2D3B");
});
