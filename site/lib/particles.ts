export const PARTICLE_COLORS = ["#F0B82E", "#FFD23F", "#2F8CFF", "#5CC8FF", "#FFFFFF"];

export type Point = { x: number; y: number; color: string };

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Height of the mountain silhouette (0 = top) at horizontal position x in 0..1. */
function ridge(x: number): number {
  const main = 0.12 + Math.abs(x - 0.58) * 1.5;
  const side = 0.42 + Math.abs(x - 0.22) * 1.3;
  return Math.min(main, side, 0.95);
}

/** Deterministic particles filling a mountain-peak shape, scattered with a thin ambient halo. */
export function buildPeakPoints(count: number, seed: number): Point[] {
  const rand = mulberry32(seed);
  const points: Point[] = [];
  while (points.length < count) {
    const x = rand();
    const y = rand();
    const inside = y >= ridge(x) && y <= 0.98;
    const halo = rand() < 0.08;
    if (!inside && !halo) continue;
    points.push({ x, y, color: PARTICLE_COLORS[Math.floor(rand() * PARTICLE_COLORS.length)] });
  }
  return points;
}
