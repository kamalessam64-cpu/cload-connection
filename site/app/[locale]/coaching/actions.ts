"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { checkIntake } from "@/lib/coaching";
import { applyAsCoach, coachByInvite, coachOf, headCoachId, linkClient, saveIntake } from "@/lib/coaching-repo";
import { text } from "@/lib/people";

export type FormState = { errors?: string[]; ok?: boolean };

const signIn = (locale: string, next: string) => redirect(`/${locale}/account?next=${encodeURIComponent(next)}`);

/** Joins the coach whose invite link was opened, then goes to the intake form. */
export async function joinCoachAction(locale: string, code: string) {
  const user = await getCurrentUser();
  if (!user) signIn(locale, `/${locale}/coaching/join/${code}`);
  const coach = await coachByInvite(code);
  if (!coach) redirect(`/${locale}/coaching`);
  if (coach.coachId !== user!.id) await linkClient(user!.id, coach.coachId);
  redirect(`/${locale}/coaching/intake`);
}

/** Starts coaching with Peak directly (no invite): the head coach takes the client unless they already have a coach. */
export async function startCoachingAction(locale: string) {
  const user = await getCurrentUser();
  if (!user) signIn(locale, `/${locale}/coaching/start`);
  if (!(await coachOf(user!.id))) {
    const head = await headCoachId();
    if (head && head !== user!.id) await linkClient(user!.id, head);
  }
  redirect(`/${locale}/coaching/intake`);
}

export async function saveIntakeAction(locale: string, _prev: FormState, form: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) signIn(locale, `/${locale}/coaching/intake`);
  if (!(await coachOf(user!.id))) return { errors: ["coach"] };
  const r = checkIntake((k) => form.get(k), (k) => form.getAll(k));
  if (!r.ok) return { errors: r.errors };
  await saveIntake(user!.id, r.data, r.healthFlag);
  revalidatePath(`/${locale}/train`);
  redirect(`/${locale}/train?welcome=1`);
}

export async function applyCoachAction(locale: string, _prev: FormState, form: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) signIn(locale, `/${locale}/coaching/coach-apply`);
  const errors: string[] = [];
  const specialty = text(form.get("specialty"), 120);
  const city = text(form.get("city"), 80);
  const yearsRaw = text(form.get("experienceYears"), 3);
  const years = yearsRaw === "" ? undefined : Number(yearsRaw);
  if (!specialty) errors.push("specialty");
  if (!city) errors.push("city");
  if (years !== undefined && (!Number.isInteger(years) || years < 0 || years > 60)) errors.push("experienceYears");
  if (!form.get("consent")) errors.push("consent");
  if (errors.length) return { errors };
  await applyAsCoach(user!.id, { specialty, city, experienceYears: years, certifications: text(form.get("certifications"), 300), bio: String(form.get("bio") ?? "").trim().slice(0, 1500) });
  return { ok: true };
}
