// @vitest-environment node
import { test, expect } from "vitest";
import { examSeconds, gradeExam, isAnswered, normalizeText, parseExam, publicExam, revealFor, type Exam } from "@/lib/exam";

const bi = (en: string, ar = "") => ({ en, ar: ar || en });
const opt = (id: string, en: string) => ({ id, text: bi(en) });

const exam: Exam = {
  passMark: 70,
  maxAttempts: 3,
  questions: [
    { id: "single", type: "single", points: 1, text: bi("Power equals?"), options: [opt("a", "Force x Velocity"), opt("b", "Mass")], correct: ["a"] },
    { id: "multi", type: "multiple", points: 2, text: bi("Pick the strength qualities"), options: [opt("a", "Max strength"), opt("b", "Colour"), opt("c", "Power")], correct: ["a", "c"] },
    { id: "tf", type: "truefalse", points: 1, text: bi("A deload is planned"), options: [opt("true", "True"), opt("false", "False")], correct: ["true"] },
    { id: "short", type: "short", points: 1, text: bi("What does RPE stand for?"), accepted: ["rate of perceived exertion", "معدل الجهد المدرك"] },
    { id: "num", type: "numeric", points: 1, text: bi("Body-weight multiple before depth jumps?"), answer: 1.5, tolerance: 0.1 },
    { id: "order", type: "ordering", points: 1, text: bi("Order the phases"), options: [opt("f", "Fatigue"), opt("r", "Recovery"), opt("s", "Supercompensation")] },
    {
      id: "match",
      type: "matching",
      points: 2,
      text: bi("Match the term"),
      pairs: [
        { id: "p1", left: bi("RPE"), right: bi("Effort") },
        { id: "p2", left: bi("VBT"), right: bi("Bar speed") },
      ],
    },
    { id: "essay", type: "essay", points: 2, text: bi("Explain supercompensation"), guidance: bi("Mentions timing of the next stimulus") },
  ],
};

const perfect = {
  single: "a",
  multi: ["c", "a"],
  tf: "true",
  short: "  Rate of Perceived  Exertion ",
  num: "1.45",
  order: ["f", "r", "s"],
  match: { p1: "p1", p2: "p2" },
  essay: "Growth happens after recovery when the next session is timed well.",
};

test("every auto-graded type scores full points when correct; essays wait for review", () => {
  const r = gradeExam(exam, perfect);
  const auto = r.results.filter((x) => x.questionId !== "essay");
  expect(auto.every((x) => x.status === "correct")).toBe(true);
  expect(r.results.find((x) => x.questionId === "essay")?.status).toBe("pending");
  expect(r.needsReview).toBe(true);
  expect(r.passed).toBe(false);
  expect(r.total).toBe(11);
  expect(r.score).toBe(9);
});

test("the admin's essay points complete the grade and decide the pass", () => {
  const r = gradeExam(exam, perfect, { essay: 2 });
  expect(r).toMatchObject({ score: 11, total: 11, percent: 100, passed: true, needsReview: false });
  const low = gradeExam(exam, { ...perfect, multi: ["a"], match: {} }, { essay: 0 });
  expect(low.passed).toBe(false);
  // manual points never exceed the question's points
  expect(gradeExam(exam, perfect, { essay: 99 }).score).toBe(11);
});

test("multiple choice needs the exact set; matching gives partial credit; ordering is all or nothing", () => {
  const r = gradeExam(exam, { ...perfect, multi: ["a", "b", "c"], match: { p1: "p1", p2: "p1" }, order: ["r", "f", "s"] }, { essay: 2 });
  const by = (id: string) => r.results.find((x) => x.questionId === id)!;
  expect(by("multi")).toMatchObject({ status: "wrong", earned: 0 });
  expect(by("match")).toMatchObject({ status: "partial", earned: 1, points: 2 });
  expect(by("order")).toMatchObject({ status: "wrong", earned: 0 });
});

test("numeric answers respect the tolerance and reject non-numbers", () => {
  const g = (num: string) => gradeExam(exam, { ...perfect, num }, { essay: 2 }).results.find((x) => x.questionId === "num")!.status;
  expect(g("1.6")).toBe("correct");
  expect(g("1.61")).toBe("wrong");
  expect(g("1,5")).toBe("correct");
  expect(g("abc")).toBe("wrong");
});

test("short answers ignore case, spacing, punctuation and Arabic spelling variants", () => {
  expect(normalizeText("  Rate, of Perceived Exertion! ")).toBe("rate of perceived exertion");
  expect(normalizeText("مُعَدَّلُ الجُهْدِ المُدْرَك")).toBe(normalizeText("معدل الجهد المدرك"));
  expect(normalizeText("أحمد إسلام آمنة")).toBe("احمد اسلام امنه");
  const g = (short: string) => gradeExam(exam, { ...perfect, short }, { essay: 2 }).results.find((x) => x.questionId === "short")!.status;
  expect(g("معدّل الجهد المدرَك")).toBe("correct");
  expect(g("rate of exertion")).toBe("wrong");
});

test("missing answers count as wrong, never as errors", () => {
  const r = gradeExam(exam, {}, { essay: 0 });
  expect(r.score).toBe(0);
  expect(r.results.every((x) => x.status === "wrong")).toBe(true);
});

test("the public exam hides every answer and shuffles ordering and matching", () => {
  const pub = publicExam(exam);
  const text = JSON.stringify(pub);
  for (const secret of ["correct", "accepted", "rate of perceived", "\"answer\"", "tolerance", "guidance"]) expect(text).not.toContain(secret);
  const order = pub.questions.find((q) => q.id === "order")!;
  expect(order.items!.map((i) => i.id)).not.toEqual(["f", "r", "s"]);
  expect([...order.items!.map((i) => i.id)].sort()).toEqual(["f", "r", "s"]);
  const match = pub.questions.find((q) => q.id === "match")!;
  expect(match.lefts!.map((l) => l.id)).toEqual(["p1", "p2"]);
  expect([...match.rights!.map((r) => r.id)].sort()).toEqual(["p1", "p2"]);
  // the shuffle is stable, so reloading the page shows the same order
  expect(JSON.stringify(publicExam(exam))).toBe(text);
});

test("parseExam keeps valid questions of every type and drops broken ones", () => {
  const raw = {
    passMark: 150,
    maxAttempts: 0,
    questions: [
      ...exam.questions,
      { id: "legacy", text: bi("Old style"), options: [opt("a", "x"), opt("b", "y")], correct: "a" },
      { id: "bad-single", type: "single", text: bi("Two answers?"), options: [opt("a", "x"), opt("b", "y")], correct: ["a", "b"] },
      { id: "bad-short", type: "short", text: bi("No accepted answers"), accepted: [" "] },
      { id: "bad-num", type: "numeric", text: bi("No number"), answer: "x" },
      { id: "bad-match", type: "matching", text: bi("One pair"), pairs: [{ id: "p", left: bi("a"), right: bi("b") }] },
      { id: "bad-order", type: "ordering", text: bi("One item"), options: [opt("a", "x")] },
      { id: "empty", type: "essay", text: bi("") },
    ],
  };
  const parsed = parseExam(JSON.stringify(raw))!;
  expect(parsed.passMark).toBe(100);
  expect(parsed.maxAttempts).toBeNull();
  expect(parsed.questions.map((q) => q.id)).toEqual(["single", "multi", "tf", "short", "num", "order", "match", "essay", "legacy"]);
  expect(parsed.questions.find((q) => q.id === "legacy")).toMatchObject({ type: "single", correct: ["a"] });
  // true/false always gets its two fixed options
  expect(parsed.questions.find((q) => q.id === "tf")?.options?.map((o) => o.id)).toEqual(["true", "false"]);
});

test("parseExam rejects garbage and exams with no usable question", () => {
  expect(parseExam("not json")).toBeNull();
  expect(parseExam(JSON.stringify({ passMark: 70, questions: [] }))).toBeNull();
  expect(parseExam(null)).toBeNull();
});

test("isAnswered understands every type", () => {
  expect(isAnswered({ type: "single" }, "a")).toBe(true);
  expect(isAnswered({ type: "single" }, "")).toBe(false);
  expect(isAnswered({ type: "multiple" }, [])).toBe(false);
  expect(isAnswered({ type: "multiple" }, ["a"])).toBe(true);
  expect(isAnswered({ type: "matching", lefts: [{ id: "p1" }, { id: "p2" }] }, { p1: "p2" })).toBe(false);
  expect(isAnswered({ type: "matching", lefts: [{ id: "p1" }, { id: "p2" }] }, { p1: "p2", p2: "p1" })).toBe(true);
  expect(isAnswered({ type: "essay" }, "   ")).toBe(false);
});

test("revealFor gives the right answer per type and nothing for essays", () => {
  const q = (id: string) => exam.questions.find((x) => x.id === id)!;
  expect(revealFor(q("multi"))).toEqual({ options: ["a", "c"] });
  expect(revealFor(q("num"))).toEqual({ text: "1.5 ± 0.1" });
  expect(revealFor(q("order"))).toEqual({ order: ["f", "r", "s"] });
  expect(revealFor(q("essay"))).toBeUndefined();
});

test("every question gets a suitable time limit by type, and admins can change it within limits", () => {
  const parsed = parseExam(JSON.stringify({ passMark: 50, questions: exam.questions }))!;
  const secs = Object.fromEntries(parsed.questions.map((q) => [q.type, q.seconds]));
  expect(secs).toEqual({ single: 30, multiple: 45, truefalse: 20, short: 60, numeric: 60, ordering: 60, matching: 90, essay: 300 });
  const custom = parseExam(JSON.stringify({ passMark: 50, questions: [{ ...exam.questions[0], seconds: 5 }, { ...exam.questions[1], id: "m2", seconds: 99999 }, { ...exam.questions[2], id: "t2", seconds: 75 }] }))!;
  expect(custom.questions.map((q) => q.seconds)).toEqual([10, 1800, 75]);
  expect(publicExam(custom).questions.map((q) => q.seconds)).toEqual([10, 1800, 75]);
  expect(examSeconds(custom)).toBe(1885);
});

test("unanswered questions (time ran out) are simply wrong", () => {
  const r = gradeExam(exam, { single: "a" }, { essay: 0 });
  expect(r.results.find((x) => x.questionId === "single")?.status).toBe("correct");
  expect(r.results.find((x) => x.questionId === "short")?.status).toBe("wrong");
});
