/**
 * The coach's "needs attention" list: which clients need action now, most urgent first.
 * Pure rules over data the site already has; attention-repo gathers it.
 */

export type AttentionInput = {
  id: number;
  name: string;
  healthFlag: boolean;
  intakeAt?: string;
  activeProgram?: string;
  lastWorkout?: string;
  unreplied: number;
  goal?: string;
  /** Average protein over the logged days of the last 7, and how many days were logged. */
  protein?: { avg: number; target: number; days: number };
  /** Body weight from the latest check-ins, oldest first. */
  weights: number[];
};

export type Reason = "health" | "checkin" | "program" | "quiet" | "protein" | "weight" | "intake";
export type Attention = { id: number; name: string; reasons: Reason[]; score: number; days?: number };

const WEIGHT: Record<Reason, number> = { health: 60, checkin: 40, program: 30, quiet: 20, weight: 15, protein: 10, intake: 5 };

const daysSince = (sqlTime: string, now: number) => Math.floor((now - new Date(sqlTime.replace(" ", "T") + "Z").getTime()) / 86400000);

export function attentionList(clients: AttentionInput[], now: number): Attention[] {
  const out: Attention[] = [];
  for (const c of clients) {
    const reasons: Reason[] = [];
    let days: number | undefined;
    if (!c.intakeAt) reasons.push("intake");
    // a health "yes" matters most before the first program is written
    if (c.healthFlag && !c.activeProgram) reasons.push("health");
    if (c.unreplied > 0) reasons.push("checkin");
    if (c.intakeAt && !c.activeProgram) reasons.push("program");
    if (c.activeProgram) {
      days = c.lastWorkout ? daysSince(c.lastWorkout, now) : undefined;
      if (days === undefined || days >= 5) reasons.push("quiet");
    }
    if (c.protein && c.protein.days >= 3 && c.protein.target > 0 && c.protein.avg < c.protein.target * 0.8) reasons.push("protein");
    if (c.weights.length >= 2) {
      const change = c.weights[c.weights.length - 1] - c.weights[0];
      if ((c.goal === "fat-loss" && change >= 1) || (c.goal === "muscle" && change <= -1)) reasons.push("weight");
    }
    if (reasons.length) out.push({ id: c.id, name: c.name, reasons: reasons.sort((a, b) => WEIGHT[b] - WEIGHT[a]), score: reasons.reduce((s, r) => s + WEIGHT[r], 0), days });
  }
  return out.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
}
