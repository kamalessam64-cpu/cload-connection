import { test, expect } from "vitest";
import { attentionList, type AttentionInput } from "@/lib/attention";

const now = Date.parse("2026-10-24T12:00:00Z");
const base: AttentionInput = { id: 1, name: "A", healthFlag: false, intakeAt: "2026-10-01 10:00:00", activeProgram: "Plan", lastWorkout: "2026-10-23 10:00:00", unreplied: 0, goal: "strength", weights: [] };

test("a client on track is not listed", () => {
  expect(attentionList([base], now)).toEqual([]);
});

test("reasons are found and the most urgent client comes first", () => {
  const list = attentionList(
    [
      { ...base, id: 2, name: "Quiet", lastWorkout: "2026-10-15 10:00:00" },
      { ...base, id: 3, name: "New", activeProgram: undefined, healthFlag: true },
      { ...base, id: 4, name: "Waiting", unreplied: 1 },
      { ...base, id: 5, name: "No intake", intakeAt: undefined, activeProgram: undefined },
    ],
    now,
  );
  expect(list.map((a) => a.name)).toEqual(["New", "Waiting", "Quiet", "No intake"]);
  expect(list[0].reasons).toEqual(["health", "program"]);
  expect(list[2]).toMatchObject({ reasons: ["quiet"], days: 9 });
  expect(list[3].reasons).toEqual(["intake"]); // no program asked for before the intake is in
});

test("protein and weight trend are judged against the goal", () => {
  const low = { ...base, protein: { avg: 90, target: 140, days: 4 } };
  expect(attentionList([low], now)[0].reasons).toEqual(["protein"]);
  expect(attentionList([{ ...low, protein: { avg: 90, target: 140, days: 2 } }], now)).toEqual([]); // too few days to judge
  expect(attentionList([{ ...base, goal: "fat-loss", weights: [80, 80.6, 81.2] }], now)[0].reasons).toEqual(["weight"]);
  expect(attentionList([{ ...base, goal: "fat-loss", weights: [81, 80] }], now)).toEqual([]);
  expect(attentionList([{ ...base, goal: "muscle", weights: [70, 68.8] }], now)[0].reasons).toEqual(["weight"]);
});
