import { test, expect } from "vitest";
import { scoreWeek, weeklySummary, type WeekInput } from "@/lib/weekly";

const w = (o: Partial<WeekInput>): WeekInput => ({ planned: 3, workoutDays: [], foodDays: [], checkinWeeks: [], tracksFood: false, ...o });

test("a week counts workouts, food days and the check-in", () => {
  const s = scoreWeek("2026-10-19", w({ workoutDays: ["2026-10-19", "2026-10-21", "2026-10-26"], foodDays: ["2026-10-19", "2026-10-19", "2026-10-20"], checkinWeeks: ["2026-10-19"] }));
  expect(s).toEqual({ week: "2026-10-19", workouts: 2, planned: 3, foodDays: 2, checkin: true, good: false });
});

test("good weeks need every workout and the check-in, and food only when tracked", () => {
  const done = { workoutDays: ["2026-10-19", "2026-10-21", "2026-10-23"], checkinWeeks: ["2026-10-19"] };
  expect(scoreWeek("2026-10-19", w(done)).good).toBe(true);
  expect(scoreWeek("2026-10-19", w({ ...done, tracksFood: true, foodDays: ["2026-10-19", "2026-10-20"] })).good).toBe(false);
  expect(scoreWeek("2026-10-19", w({ ...done, tracksFood: true, foodDays: ["2026-10-19", "2026-10-20", "2026-10-21", "2026-10-22"] })).good).toBe(true);
  expect(scoreWeek("2026-10-19", w({ ...done, planned: 0 })).good).toBe(false);
});

test("the streak counts good weeks in a row and includes this week once it is good", () => {
  const weeks = ["2026-10-05", "2026-10-12", "2026-10-19"];
  const input = w({ planned: 1, workoutDays: weeks, checkinWeeks: weeks });
  expect(weeklySummary("2026-10-22", input).streak).toBe(3);
  expect(weeklySummary("2026-10-27", input).streak).toBe(3); // a new week has not started badly yet
  expect(weeklySummary("2026-10-22", w({ planned: 1, workoutDays: weeks, checkinWeeks: ["2026-10-05", "2026-10-19"] })).streak).toBe(1);
});
