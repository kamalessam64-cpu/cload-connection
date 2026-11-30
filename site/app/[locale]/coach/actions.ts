"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { templateDays, TEMPLATES, type TemplateId } from "@/lib/coaching";
import {
  assignProgram,
  canCoach,
  cleanDays,
  coachOf,
  createCustomExercise,
  createProgram,
  deleteProgram,
  ensureInviteCode,
  getProgram,
  setExerciseMedia,
  updateProgram,
} from "@/lib/coaching-repo";
import { BODY_PARTS, libraryExercise } from "@/lib/exercises";
import { getCheckin, replyToCheckin } from "@/lib/checkins-repo";
import { replyMail, sendCoachingMail } from "@/lib/coaching-email";
import { parseMeals, parseTargets } from "@/lib/nutrition";
import { createCustomFood, deleteCustomFood, knownFoodIds, saveNutritionPlan } from "@/lib/nutrition-repo";
import { text } from "@/lib/people";
import { getUserById, type User } from "@/lib/repo";

/** Coaches and admins only. Everyone else is sent to the coaching page. */
async function requireCoach(locale: string): Promise<User> {
  const user = await getCurrentUser();
  if (!user || (user.role !== "coach" && user.role !== "admin")) redirect(`/${locale}/coaching`);
  return user;
}

const ownsProgram = (user: User, coachId: number) => user.role === "admin" || user.id === coachId;

const safeLink = (v: unknown) => {
  const s = text(v, 300);
  try {
    const u = new URL(s);
    return u.protocol === "https:" ? u.toString() : "";
  } catch {
    return "";
  }
};

export async function renewInviteAction(locale: string) {
  const user = await requireCoach(locale);
  await ensureInviteCode(user.id, true);
  revalidatePath(`/${locale}/coach`);
}

/** New program from a template (or empty), optionally for a client. */
export async function newProgramAction(locale: string, form: FormData) {
  const user = await requireCoach(locale);
  const template = String(form.get("template") ?? "") as TemplateId;
  const clientId = Number(form.get("clientId")) || undefined;
  if (clientId && !(await canCoach(user, clientId))) redirect(`/${locale}/coach`);
  const lang = locale === "ar" ? "ar" : "en";
  const tpl = template in TEMPLATES ? TEMPLATES[template] : undefined;
  const p = await createProgram({ coachId: user.id, clientId, name: tpl ? tpl.name[lang] : lang === "ar" ? "برنامج جديد" : "New program", days: tpl ? templateDays(template) : [{ key: "d1", name: lang === "ar" ? "اليوم 1" : "Day 1", items: [] }] });
  redirect(`/${locale}/coach/programs/${p.id}`);
}

export type SaveState = { ok?: boolean; savedAt?: number; error?: string };

export async function saveProgramAction(locale: string, id: number, _prev: SaveState, form: FormData): Promise<SaveState> {
  const user = await requireCoach(locale);
  const p = await getProgram(id);
  if (!p || !ownsProgram(user, p.coachId)) return { error: "missing" };
  let raw: unknown;
  try {
    raw = JSON.parse(String(form.get("days") ?? "[]"));
  } catch {
    return { error: "invalid" };
  }
  const days = await cleanDays(raw, user.role === "admin" ? null : user.id);
  await updateProgram(id, { name: text(form.get("name"), 80) || p.name, notes: String(form.get("notes") ?? "").trim().slice(0, 2000), days, progression: form.get("progression") === null ? undefined : form.get("progression") === "1" });
  revalidatePath(`/${locale}/coach/programs/${id}`);
  return { ok: true, savedAt: Date.now() };
}

export async function assignProgramAction(locale: string, programId: number, form: FormData) {
  const user = await requireCoach(locale);
  const clientId = Number(form.get("clientId"));
  const p = await getProgram(programId);
  if (!p || !ownsProgram(user, p.coachId) || !(await canCoach(user, clientId))) redirect(`/${locale}/coach`);
  await assignProgram(programId, clientId, p.coachId);
  revalidatePath(`/${locale}/coach/clients/${clientId}`);
  redirect(`/${locale}/coach/clients/${clientId}?assigned=1`);
}

export async function deleteProgramAction(locale: string, programId: number) {
  const user = await requireCoach(locale);
  const p = await getProgram(programId);
  if (p && ownsProgram(user, p.coachId)) await deleteProgram(programId);
  redirect(`/${locale}/coach`);
}

export type ExerciseState = { ok?: boolean; errors?: string[] };

export async function createExerciseAction(locale: string, _prev: ExerciseState, form: FormData): Promise<ExerciseState> {
  const user = await requireCoach(locale);
  const name = text(form.get("name"), 80).toLowerCase();
  const bodyPart = String(form.get("bodyPart") ?? "");
  const errors: string[] = [];
  if (name.length < 3) errors.push("name");
  if (!(BODY_PARTS as readonly string[]).includes(bodyPart)) errors.push("bodyPart");
  const mediaRaw = text(form.get("media"), 300);
  const media = safeLink(mediaRaw);
  if (mediaRaw && !media) errors.push("media");
  if (errors.length) return { errors };
  await createCustomExercise(user.id, {
    name,
    bodyPart,
    equipment: text(form.get("equipment"), 40).toLowerCase() || "body weight",
    target: text(form.get("target"), 40).toLowerCase(),
    steps: String(form.get("steps") ?? "").split("\n").map((s) => s.trim()).filter(Boolean).slice(0, 10).map((s) => s.slice(0, 300)),
    media,
  });
  revalidatePath(`/${locale}/coach/exercises`);
  return { ok: true };
}

/** Attaches the coach's own demo video (or a licensed animation link) to a library exercise. */
export async function setMediaAction(locale: string, exerciseId: string, form: FormData) {
  const user = await requireCoach(locale);
  if (!libraryExercise(exerciseId)) return;
  await setExerciseMedia(user.id, exerciseId, safeLink(form.get("media")));
  revalidatePath(`/${locale}/coach/exercises`);
}

/** Assign form on a client page: the program comes from the select box. */
export async function assignSelectedAction(locale: string, form: FormData) {
  await assignProgramAction(locale, Number(form.get("programId")), form);
}

// ---------- nutrition ----------

export type NutritionSaveState = { ok?: boolean; savedAt?: number; error?: "targets" | "missing" };

/** Saves a client's daily targets, written meal plan and notes. */
export async function saveNutritionAction(locale: string, clientId: number, _prev: NutritionSaveState, form: FormData): Promise<NutritionSaveState> {
  const user = await requireCoach(locale);
  if (!(await canCoach(user, clientId))) return { error: "missing" };
  const hasTargets = String(form.get("kcal") ?? "").trim() !== "";
  const targets = hasTargets ? parseTargets((k) => form.get(k)) : null;
  if (hasTargets && !targets) return { error: "targets" };
  let raw: unknown;
  try {
    raw = JSON.parse(String(form.get("meals") ?? "[]"));
  } catch {
    raw = [];
  }
  const coach = await coachOf(clientId);
  const meals = parseMeals(raw, await knownFoodIds(coach?.coachId ?? user.id));
  await saveNutritionPlan(clientId, coach?.coachId ?? user.id, { targets, meals, notes: String(form.get("notes") ?? "").trim().slice(0, 2000) });
  revalidatePath(`/${locale}/coach/clients/${clientId}/nutrition`);
  return { ok: true, savedAt: Date.now() };
}

export type FoodState = { ok?: boolean; errors?: string[] };

/** A coach adds a food that is not in the USDA list (a local dish or a brand), with values per 100 g. */
export async function createFoodAction(locale: string, _prev: FoodState, form: FormData): Promise<FoodState> {
  const user = await requireCoach(locale);
  const name = text(form.get("name"), 80);
  const num = (k: string, max: number) => {
    const v = Number(String(form.get(k) ?? "").replace(",", "."));
    return Number.isFinite(v) && v >= 0 && v <= max ? Math.round(v * 10) / 10 : NaN;
  };
  const values = { kcal: num("kcal", 900), protein: num("protein", 100), carbs: num("carbs", 100), fat: num("fat", 100), fiber: num("fiber", 100) || 0 };
  const errors: string[] = [];
  if (name.length < 2) errors.push("name");
  if ([values.kcal, values.protein, values.carbs, values.fat].some(Number.isNaN)) errors.push("values");
  else if (values.protein + values.carbs + values.fat > 100) errors.push("values");
  const portionLabel = text(form.get("portionLabel"), 40);
  const portionGrams = num("portionGrams", 3000);
  if (portionLabel && !(portionGrams > 0)) errors.push("portion");
  if (errors.length) return { errors };
  await createCustomFood(user.id, { name, nameAr: text(form.get("nameAr"), 80) || undefined, ...values, portions: portionLabel ? [{ label: portionLabel, grams: portionGrams }] : [] });
  revalidatePath(`/${locale}/coach/foods`);
  return { ok: true };
}

export async function deleteFoodAction(locale: string, foodId: string) {
  const user = await requireCoach(locale);
  await deleteCustomFood(user.role === "admin" ? null : user.id, foodId);
  revalidatePath(`/${locale}/coach/foods`);
}

// ---------- check-ins ----------

/** The coach answers a client's weekly check-in. Sending an empty reply clears it. */
export async function replyCheckinAction(locale: string, checkinId: number, form: FormData) {
  const user = await requireCoach(locale);
  const c = await getCheckin(checkinId);
  if (!c || !(await canCoach(user, c.clientId))) redirect(`/${locale}/coach`);
  const reply = String(form.get("reply") ?? "").trim().slice(0, 3000);
  await replyToCheckin(checkinId, user.id, reply);
  // the client is emailed for the first reply only, not for later edits of it
  if (reply && !c.reply) {
    const client = await getUserById(c.clientId);
    if (client) await sendCoachingMail(replyMail(client.email, user.name));
  }
  revalidatePath(`/${locale}/coach/clients/${c.clientId}/checkins`);
  redirect(`/${locale}/coach/clients/${c.clientId}/checkins?replied=${checkinId}#checkin-${checkinId}`);
}
