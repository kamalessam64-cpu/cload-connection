/**
 * Weekly check-ins: body weight, measurements, sleep, energy and notes, with optional progress photos.
 * Pure rules only; storage is in checkins-repo.ts.
 */

export const MEASUREMENTS = ["waistCm", "hipsCm", "chestCm", "armCm", "thighCm"] as const;
export type Measurement = (typeof MEASUREMENTS)[number];
export const POSES = ["front", "side", "back"] as const;
export type Pose = (typeof POSES)[number];

export type CheckinData = {
  weightKg?: number;
  waistCm?: number;
  hipsCm?: number;
  chestCm?: number;
  armCm?: number;
  thighCm?: number;
  /** Average hours of sleep a night this week. */
  sleepHours?: number;
  /** 1 (very low) to 5 (very high). */
  energy?: number;
  notes: string;
};

export type CheckinPhoto = { mediaId: number; pose: Pose };

export type Checkin = CheckinData & {
  id: number;
  clientId: number;
  week: string;
  photos: CheckinPhoto[];
  /** form-check videos, at most two a week */
  videos: { mediaId: number }[];
  reply: string;
  repliedAt?: string;
  createdAt: string;
  updatedAt: string;
};

const RANGES: Record<Exclude<keyof CheckinData, "notes" | "energy">, [number, number]> = {
  weightKg: [25, 350],
  waistCm: [40, 250],
  hipsCm: [50, 250],
  chestCm: [50, 250],
  armCm: [15, 80],
  thighCm: [25, 120],
  sleepHours: [0, 16],
};

/** The Monday that starts the week of a day (YYYY-MM-DD). Check-ins are one per client per week. */
export function weekOf(day: string): string {
  const d = new Date(`${day}T12:00:00Z`);
  const back = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - back);
  return d.toISOString().slice(0, 10);
}

/** Checks a check-in form. Every number is optional, but the client must send at least one thing. */
export function checkCheckin(get: (k: string) => unknown): { ok: true; data: CheckinData } | { ok: false; errors: string[] } {
  const errors: string[] = [];
  const data: CheckinData = { notes: String(get("notes") ?? "").trim().slice(0, 1500) };
  for (const [k, [min, max]] of Object.entries(RANGES) as [keyof typeof RANGES, [number, number]][]) {
    const raw = String(get(k) ?? "").trim().replace(",", ".");
    if (!raw) continue;
    const n = Number(raw);
    if (!Number.isFinite(n) || n < min || n > max) errors.push(k);
    else data[k] = Math.round(n * 10) / 10;
  }
  const e = String(get("energy") ?? "").trim();
  if (e) {
    const n = Number(e);
    if (!Number.isInteger(n) || n < 1 || n > 5) errors.push("energy");
    else data.energy = n;
  }
  if (errors.length) return { ok: false, errors };
  return { ok: true, data };
}

export const isEmpty = (d: CheckinData, photos: number) => photos === 0 && !d.notes && Object.entries(d).every(([k, v]) => k === "notes" || v === undefined);

/** Change in each number since the previous check-in that has it, and since the first one. */
export function changes(list: Pick<Checkin, "week" | keyof CheckinData>[], key: Exclude<keyof CheckinData, "notes">) {
  const withValue = [...list].filter((c) => c[key] !== undefined).sort((a, b) => a.week.localeCompare(b.week));
  if (withValue.length === 0) return null;
  const last = withValue[withValue.length - 1][key] as number;
  const prev = withValue.length > 1 ? (withValue[withValue.length - 2][key] as number) : undefined;
  const first = withValue[0][key] as number;
  const r = (n: number) => Math.round(n * 10) / 10;
  return { last, sincePrevious: prev === undefined ? undefined : r(last - prev), sinceStart: withValue.length > 1 ? r(last - first) : undefined, points: withValue.map((c) => ({ week: c.week, value: c[key] as number })) };
}

/** A check-in is due when there is none for the current week. */
export const isDue = (latestWeek: string | undefined, today: string) => latestWeek !== weekOf(today);

export const PHOTO_MAX_BYTES = 12 * 1024 * 1024;
