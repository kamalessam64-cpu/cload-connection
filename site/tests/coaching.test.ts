// @vitest-environment node
import { test, expect, describe, beforeAll } from "vitest";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { TEMPLATES, checkIntake, e1rm, findRecords, lastSessionSets, lastValues, repRange, suggestLoad, parseDays, parseSets, targetReps, templateDays, type LoggedSet, type TemplateId } from "@/lib/coaching";
import { libraryCount, libraryExercise, searchExercises } from "@/lib/exercises";

process.env.PEAK_DB_URL = "file:" + join(mkdtempSync(join(tmpdir(), "peak-coach-")), "test.db").replace(/\\/g, "/");
const repo = await import("@/lib/repo");
const coach = await import("@/lib/coaching-repo");

describe("exercise library", () => {
  test("holds the 1,324 dataset exercises, text only", () => {
    expect(libraryCount()).toBe(1324);
    const bench = libraryExercise("0025")!;
    expect(bench.name).toBe("barbell bench press");
    expect(bench.steps.length).toBeGreaterThan(2);
    expect(JSON.stringify(bench)).not.toMatch(/gif|gymvisual|\.mp4/i);
  });
  test("search matches every word and filters", () => {
    const hits = searchExercises("bench press", { equipment: "dumbbell" });
    expect(hits.length).toBeGreaterThan(0);
    expect(hits.every((h) => h.name.includes("bench") && h.equipment === "dumbbell")).toBe(true);
    expect(searchExercises("squat", { bodyPart: "upper legs", limit: 5 })).toHaveLength(5);
  });
  test("every template uses real library exercises", () => {
    for (const id of Object.keys(TEMPLATES) as TemplateId[]) for (const d of templateDays(id)) for (const it of d.items) expect(libraryExercise(it.exerciseId), `${id} ${it.exerciseId}`).toBeTruthy();
  });
});

describe("program rules", () => {
  const known = (id: string) => id === "0025" || id === "c1";
  test("cleans the builder's days and drops unknown exercises", () => {
    const [d] = parseDays([{ key: "mon", name: " Push ", items: [
      { exerciseId: "0025", sets: 99, reps: "8-12", load: "60", rir: 9, rest: 9999, tempo: "3-1-2", group: "a" },
      { exerciseId: "9999", sets: 3 },
      { exerciseId: "c1", reps: "lots", load: "heavy" },
    ] }], known);
    expect(d.name).toBe("Push");
    expect(d.items).toHaveLength(2);
    expect(d.items[0]).toMatchObject({ sets: 10, reps: "8-12", load: "60", rir: 5, rest: 600, tempo: "3-1-2", group: "A" });
    expect(d.items[1]).toMatchObject({ reps: "10", load: "" });
  });
  test("target reps read the top of a range", () => {
    expect(targetReps("8-12")).toBe(12);
    expect(targetReps("5")).toBe(5);
    expect(targetReps("30s")).toBe(30);
  });
});

describe("workout logs and records", () => {
  const day = { key: "d1", name: "A", items: [{ key: "i1", exerciseId: "0025", sets: 3, reps: "5", load: "", rir: 2, rest: 90, tempo: "", notes: "", group: "" }] };
  test("only finished, valid sets are kept", () => {
    const sets = parseSets([
      { itemKey: "i1", set: 1, reps: 5, load: 60.3, done: true },
      { itemKey: "i1", set: 2, reps: 5, load: 60, done: false },
      { itemKey: "i1", set: 9, reps: 5, load: 60, done: true },
      { itemKey: "nope", set: 1, reps: 5, load: 60, done: true },
      { itemKey: "i1", set: 3, reps: 0, load: 60, done: true },
    ], day);
    expect(sets).toEqual([{ itemKey: "i1", exerciseId: "0025", set: 1, reps: 5, load: 60.25, rir: null, done: true }]);
  });
  test("records beat earlier bests; a first session is only a baseline", () => {
    const set = (load: number, reps: number, id = "0025"): LoggedSet => ({ itemKey: "i1", exerciseId: id, set: 1, reps, load, rir: null, done: true });
    expect(findRecords([set(60, 5)], [])).toEqual([]);
    const r = findRecords([set(65, 5)], [set(60, 5)]);
    expect(r.map((x) => x.kind)).toEqual(["load", "e1rm"]);
    expect(findRecords([set(0, 20, "0662")], [set(0, 15, "0662")])).toEqual([{ exerciseId: "0662", kind: "reps", value: 20, previous: 15 }]);
    expect(e1rm(100, 5)).toBe(116.7);
  });
  test("pre-fills from the last time the exercise was done", () => {
    const h = [
      { finishedAt: "2026-10-01", sets: [{ itemKey: "i1", exerciseId: "0025", set: 1, reps: 5, load: 50, rir: null, done: true }] },
      { finishedAt: "2026-10-05", sets: [{ itemKey: "i1", exerciseId: "0025", set: 2, reps: 4, load: 62.5, rir: null, done: true }, { itemKey: "i1", exerciseId: "0025", set: 1, reps: 5, load: 60, rir: null, done: true }] },
    ];
    expect(lastValues(h, "0025")).toEqual([{ reps: 5, load: 60 }, { reps: 4, load: 62.5 }]);
    expect(lastValues(h, "0043")).toEqual([]);
  });
});

describe("intake", () => {
  const base: Record<string, string> = { goal: "muscle", level: "1-3", daysPerWeek: "4", minutes: "60", age: "29", consent: "on" };
  for (const q of ["heart", "chestPain", "dizzy", "bloodPressure", "joints", "pregnant", "other"]) base[`health_${q}`] = "no";
  test("a complete form is accepted and health answers raise a flag", () => {
    const ok = checkIntake((k) => base[k], () => ["gym"]);
    expect(ok.ok && ok.healthFlag).toBe(false);
    const flagged = checkIntake((k) => ({ ...base, health_joints: "yes" })[k], () => []);
    expect(flagged.ok && flagged.healthFlag).toBe(true);
    if (flagged.ok) expect(flagged.data.kit).toEqual(["bodyweight"]);
  });
  test("missing answers are listed", () => {
    const r = checkIntake((k) => ({ goal: "x", age: "5" })[k as "goal"], () => []);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.sort()).toEqual(["age", "consent", "goal", "health", "level"].sort());
  });
});

describe("coaches and clients", () => {
  let admin = 0;
  let coachA = 0;
  let coachB = 0;
  let client = 0;
  beforeAll(async () => {
    admin = (await repo.createUser({ email: "admin@c.com", name: "Kamal", passwordHash: "x", role: "admin" })).id;
    coachA = (await repo.createUser({ email: "a@c.com", name: "Coach A", passwordHash: "x", role: "student" })).id;
    coachB = (await repo.createUser({ email: "b@c.com", name: "Coach B", passwordHash: "x", role: "student" })).id;
    client = (await repo.createUser({ email: "cl@c.com", name: "Client", passwordHash: "x", role: "student" })).id;
  });

  test("an approved coach gets the coach role and an invite code; rejecting removes the role", async () => {
    await coach.applyAsCoach(coachA, { specialty: "Strength", certifications: "NSCA-CSCS", city: "Cairo", bio: "", experienceYears: 5 });
    expect(await coach.countPendingCoaches()).toBe(1);
    await coach.decideCoach(coachA, "approved");
    expect((await repo.getUserById(coachA))?.role).toBe("coach");
    const code = (await coach.getCoachProfile(coachA))!.inviteCode!;
    expect(code).toMatch(/^[a-z0-9]{10}$/);
    expect((await coach.coachByInvite(code))?.coachId).toBe(coachA);

    await coach.applyAsCoach(coachB, { specialty: "", certifications: "", city: "", bio: "" });
    await coach.decideCoach(coachB, "approved");
    await coach.decideCoach(coachB, "rejected");
    expect((await repo.getUserById(coachB))?.role).toBe("student");
    expect(await coach.coachByInvite((await coach.getCoachProfile(coachB))!.inviteCode!)).toBeUndefined();
  });

  test("a coach only sees their own clients; admins see all", async () => {
    await coach.linkClient(client, coachA);
    const a = (await repo.getUserById(coachA))!;
    const b = { id: coachB, role: "coach" as const };
    expect(await coach.canCoach(a, client)).toBe(true);
    expect(await coach.canCoach(b, client)).toBe(false);
    expect(await coach.canCoach({ id: admin, role: "admin" }, client)).toBe(true);
    expect(await coach.canCoach({ id: client, role: "student" }, client)).toBe(false);
    expect((await coach.listClients(coachA)).map((c) => c.id)).toEqual([client]);
    expect(await coach.listClients(coachB)).toEqual([]);
    expect((await coach.headCoachId())).toBe(admin);
  });

  test("programs are copied to a client and only one is active; workouts are stored", async () => {
    const tpl = await coach.createProgram({ coachId: coachA, name: "PPL", days: templateDays("push-pull-legs") });
    const first = (await coach.assignProgram(tpl.id, client, coachA))!;
    expect(first.clientId).toBe(client);
    expect(first.id).not.toBe(tpl.id);
    const second = (await coach.assignProgram(tpl.id, client, coachA))!;
    expect((await coach.activeProgram(client))?.id).toBe(second.id);
    expect((await coach.listPrograms(coachA, client)).filter((p) => p.active)).toHaveLength(1);

    const w = await coach.saveWorkout({ clientId: client, programId: second.id, dayKey: "d1", dayName: "Push", notes: "", sets: [{ itemKey: "d1-i1", exerciseId: "0025", set: 1, reps: 8, load: 60, rir: 2, done: true }] });
    expect((await coach.listWorkouts(client))[0].id).toBe(w.id);
    expect((await coach.listClients(coachA))[0].workouts7d).toBe(1);
  });

  test("custom exercises and demo videos stay with their coach", async () => {
    const ex = await coach.createCustomExercise(coachA, { name: "sled push", bodyPart: "upper legs", equipment: "sled machine", target: "quads", steps: ["Push"], media: "https://youtu.be/x" });
    expect(ex.id).toMatch(/^c\d+$/);
    expect((await coach.knownExerciseIds(coachA))(ex.id)).toBe(true);
    expect((await coach.knownExerciseIds(coachB))(ex.id)).toBe(false);
    await coach.setExerciseMedia(coachA, "0025", "https://youtu.be/bench");
    expect((await coach.exercisesById(["0025", ex.id], coachA)).get("0025")?.media).toBe("https://youtu.be/bench");
    expect((await coach.exercisesById(["0025"], coachB)).get("0025")?.media).toBeUndefined();
  });
});

describe("load suggestions", () => {
  const set = (n: number, reps: number, load: number, rir: number | null = 2): LoggedSet => ({ itemKey: "a", exerciseId: "0025", set: n, reps, load, rir, done: true });
  const item = { sets: 3, reps: "8-10", rir: 2 };
  test("every set at the top of the range adds a small step", () => {
    expect(suggestLoad(item, [set(1, 10, 60), set(2, 10, 60), set(3, 10, 60)], { bodyPart: "chest", equipment: "barbell" })).toEqual({ load: 62.5, change: 2.5, reason: "up" });
    expect(suggestLoad(item, [set(1, 10, 100), set(2, 10, 100), set(3, 10, 100)], { bodyPart: "upper legs", equipment: "barbell" })?.load).toBe(105);
    expect(suggestLoad(item, [set(1, 10, 20), set(2, 10, 20), set(3, 10, 20)], { bodyPart: "chest", equipment: "dumbbell" })?.load).toBe(22);
  });
  test("stays when reps or effort are not there yet", () => {
    expect(suggestLoad(item, [set(1, 10, 60), set(2, 9, 60), set(3, 8, 60)])?.reason).toBe("same");
    expect(suggestLoad(item, [set(1, 10, 60), set(2, 10, 60)])?.reason).toBe("same"); // a set was skipped
    expect(suggestLoad(item, [set(1, 10, 60, 0), set(2, 10, 60, 0), set(3, 10, 60, 1)])?.reason).toBe("same"); // harder than planned
  });
  test("steps back about 5% when most sets fall clearly short", () => {
    expect(suggestLoad(item, [set(1, 6, 60), set(2, 5, 60), set(3, 8, 60)])).toEqual({ load: 57.5, change: -2.5, reason: "down" });
  });
  test("no suggestion for bodyweight, timed work or a first session", () => {
    expect(suggestLoad(item, [set(1, 10, 0)])).toBeNull();
    expect(suggestLoad({ ...item, reps: "30s" }, [set(1, 30, 10)])).toBeNull();
    expect(suggestLoad(item, [])).toBeNull();
    expect(repRange("12-8")).toEqual({ low: 8, high: 12 });
  });
  test("uses the latest session only", () => {
    const h = [
      { finishedAt: "2026-10-01 10:00:00", sets: [set(1, 10, 50)] },
      { finishedAt: "2026-10-08 10:00:00", sets: [set(1, 6, 70)] },
    ];
    expect(lastSessionSets(h, "0025").map((s) => s.load)).toEqual([70]);
  });
});
