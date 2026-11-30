import { shiftDay } from "./nutrition";
import { weekOf } from "./checkins";

/**
 * The client's week at a glance: workouts done against the plan, days with food logged, and the check-in.
 * A "good week" means every planned workout and the check-in, plus at least 4 days of food logging when the
 * coach has set nutrition targets. The streak counts good weeks in a row.
 */

export type WeekInput = {
  /** Training days in the active program (the plan for a week). */
  planned: number;
  /** Days (YYYY-MM-DD) with a finished workout, one entry per workout. */
  workoutDays: string[];
  /** Days with any food logged. */
  foodDays: string[];
  /** Weeks (Mondays) with a check-in. */
  checkinWeeks: string[];
  /** Whether the coach set nutrition targets (food logging only counts then). */
  tracksFood: boolean;
};

export type WeekScore = { week: string; workouts: number; planned: number; foodDays: number; checkin: boolean; good: boolean };

export const FOOD_DAYS_FOR_GOOD_WEEK = 4;

export function scoreWeek(week: string, w: WeekInput): WeekScore {
  const end = shiftDay(week, 6);
  const inWeek = (d: string) => d >= week && d <= end;
  const workouts = w.workoutDays.filter(inWeek).length;
  const foodDays = new Set(w.foodDays.filter(inWeek)).size;
  const checkin = w.checkinWeeks.includes(week);
  const good = w.planned > 0 && workouts >= w.planned && checkin && (!w.tracksFood || foodDays >= FOOD_DAYS_FOR_GOOD_WEEK);
  return { week, workouts, planned: w.planned, foodDays, checkin, good };
}

/** This week, and the run of good weeks before it (this week joins the run once it is good). */
export function weeklySummary(today: string, w: WeekInput, lookback = 26): { current: WeekScore; streak: number } {
  const thisWeek = weekOf(today);
  const current = scoreWeek(thisWeek, w);
  let streak = 0;
  for (let i = 1; i <= lookback; i++) {
    if (!scoreWeek(shiftDay(thisWeek, -7 * i), w).good) break;
    streak++;
  }
  return { current, streak: streak + (current.good ? 1 : 0) };
}
