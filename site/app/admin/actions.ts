"use server";

import { runBackup } from "@/lib/backup";
import { deleteAccount } from "@/lib/account-data";
import { cleanPercent } from "@/lib/pricing";
import { APPLICATION_STATUSES, deleteApplication, getUserById, setApplicationStatus, type ApplicationStatus } from "@/lib/repo";
import { files } from "@/lib/storage";
import { decideCoach, linkClient } from "@/lib/coaching-repo";
import enMessages from "@/messages/en.json";
import arMessages from "@/messages/ar.json";
import { getItems } from "@/lib/content";
import { flatten } from "@/lib/site-text";
import { resetCollection, saveCollectionJson, setSiteText } from "@/lib/repo";
import { isCollection, sanitizeItems } from "@/lib/collections";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { endSession, requireAdmin, startSession } from "@/lib/auth";
import { attemptLogin } from "@/lib/login";
import { parseExam } from "@/lib/exam";
import { sanitizePlan } from "@/lib/course-import";
import type { CourseFormat } from "@/content/courses";
import {
  addLesson, addModule, moveModule, createCourse, deleteCourse, deleteLesson, deleteModule, grantAccess, moveLesson,
  revokeAccess, setPublished, updateCourse, updateLesson, updateModule, type LessonInput, type LessonType,
  decideSeatRequest, setInquiryHandled, finishReview,
} from "@/lib/repo";

const s = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const n = (f: FormData, k: string): number | null => {
  const v = s(f, k);
  return v === "" || Number.isNaN(Number(v)) ? null : Number(v);
};
const mediaId = (f: FormData, k: string): number | null => {
  const v = n(f, k);
  return v && v > 0 ? v : null;
};

export type AdminState = { error?: string };

export async function adminLoginAction(_prev: AdminState, form: FormData): Promise<AdminState> {
  const login = await attemptLogin(s(form, "email"), String(form.get("password") ?? ""), true);
  if (!login.ok) return { error: login.reason === "busy" ? "Too many attempts. Wait 15 minutes and try again." : "Email or password is not correct." };
  await startSession(login.user.id);
  redirect("/admin");
}

export async function adminLogoutAction() {
  await endSession();
  redirect("/admin/login");
}

function courseFields(f: FormData) {
  const formats = (["online", "in-person", "hybrid"] as const).filter((x) => f.get(`format_${x}`)) as CourseFormat[];
  return {
    slug: s(f, "slug").toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, ""),
    titleEn: s(f, "titleEn"),
    titleAr: s(f, "titleAr"),
    summaryEn: s(f, "summaryEn"),
    summaryAr: s(f, "summaryAr"),
    audienceEn: s(f, "audienceEn"),
    audienceAr: s(f, "audienceAr"),
    kind: (s(f, "kind") === "series" ? "series" : "workshop") as "series" | "workshop",
    free: Boolean(f.get("free")),
    priceEgp: n(f, "priceEgp"),
    discountPercent: cleanPercent(n(f, "discountPercent")) ?? null,
    discountEnds: /^\d{4}-\d{2}-\d{2}$/.test(s(f, "discountEnds")) ? s(f, "discountEnds") : null,
    status: (s(f, "status") === "enrolling" ? "enrolling" : "waitlist") as "enrolling" | "waitlist",
    nextEn: s(f, "nextEn"),
    nextAr: s(f, "nextAr"),
    lastHeld: s(f, "lastHeld"),
    format: formats.length ? formats : (["online"] as CourseFormat[]),
    certificate: Boolean(f.get("certificate")),
    sourceUrl: s(f, "sourceUrl"),
    coverMediaId: mediaId(f, "coverMediaId"),
  };
}

export async function createCourseAction(_prev: AdminState, form: FormData): Promise<AdminState> {
  await requireAdmin();
  const c = courseFields(form);
  if (!c.slug || !c.titleEn || !c.titleAr) return { error: "Slug and both titles are required." };
  try {
    const created = await createCourse(c);
    redirect(`/admin/courses/${created.id}`);
  } catch (e) {
    if (e instanceof Error && /UNIQUE/i.test(e.message)) return { error: "That slug is already used by another course." };
    throw e;
  }
}

export async function updateCourseAction(id: number, _prev: AdminState, form: FormData): Promise<AdminState> {
  await requireAdmin();
  const c = courseFields(form);
  if (!c.slug || !c.titleEn || !c.titleAr) return { error: "Slug and both titles are required." };
  try {
    await updateCourse(id, c);
  } catch (e) {
    if (e instanceof Error && /UNIQUE/i.test(e.message)) return { error: "That slug is already used by another course." };
    throw e;
  }
  revalidatePath(`/admin/courses/${id}`);
  return {};
}

export async function setPublishedAction(id: number, published: boolean) {
  await requireAdmin();
  await setPublished(id, published);
  revalidatePath(`/admin/courses/${id}`);
  revalidatePath("/admin");
}

export async function deleteCourseAction(id: number) {
  await requireAdmin();
  await deleteCourse(id);
  redirect("/admin");
}

export async function addModuleAction(courseId: number, form: FormData) {
  await requireAdmin();
  const titleEn = s(form, "titleEn");
  const titleAr = s(form, "titleAr") || titleEn;
  if (!titleEn) return;
  await addModule(courseId, { titleEn, titleAr });
  revalidatePath(`/admin/courses/${courseId}`);
}

export async function updateModuleAction(courseId: number, moduleId: number, form: FormData) {
  await requireAdmin();
  const titleEn = s(form, "titleEn");
  if (!titleEn) return;
  await updateModule(moduleId, {
    titleEn,
    titleAr: s(form, "titleAr") || titleEn,
    descriptionEn: String(form.get("descriptionEn") ?? "").trim().slice(0, 800),
    descriptionAr: String(form.get("descriptionAr") ?? "").trim().slice(0, 800),
  });
  revalidatePath(`/admin/courses/${courseId}`);
}

export async function deleteModuleAction(courseId: number, moduleId: number) {
  await requireAdmin();
  await deleteModule(moduleId);
  revalidatePath(`/admin/courses/${courseId}`);
}

function lessonFields(f: FormData): LessonInput {
  const type = (["video", "file", "exam"].includes(s(f, "type")) ? s(f, "type") : "article") as LessonType;
  const exam = type === "exam" ? parseExam(String(f.get("examJson") ?? "")) : null;
  const titleEn = s(f, "titleEn");
  return {
    type,
    titleEn,
    titleAr: s(f, "titleAr") || titleEn,
    bodyEn: String(f.get("bodyEn") ?? ""),
    bodyAr: String(f.get("bodyAr") ?? ""),
    mediaId: type === "video" || type === "file" ? mediaId(f, "mediaId") : null,
    videoUrl: type === "video" ? s(f, "videoUrl") || null : null,
    durationMin: n(f, "durationMin"),
    // read from the uploaded video in the browser; ten hours is plenty for one lesson
    durationSec: type === "video" ? (() => { const v = n(f, "durationSec"); return v && v > 0 ? Math.min(Math.round(v), 36000) : null; })() : null,
    required: Boolean(f.get("required")),
    freePreview: Boolean(f.get("freePreview")),
    examJson: exam ? JSON.stringify(exam) : null,
  };
}

export async function saveLessonAction(courseId: number, moduleId: number, lessonId: number | null, form: FormData) {
  await requireAdmin();
  const l = lessonFields(form);
  if (!l.titleEn) return;
  if (lessonId) await updateLesson(lessonId, l);
  else await addLesson(moduleId, l);
  revalidatePath(`/admin/courses/${courseId}`);
}

export async function deleteLessonAction(courseId: number, lessonId: number) {
  await requireAdmin();
  await deleteLesson(lessonId);
  revalidatePath(`/admin/courses/${courseId}`);
}

export async function moveLessonAction(courseId: number, lessonId: number, dir: -1 | 1) {
  await requireAdmin();
  await moveLesson(lessonId, dir);
  revalidatePath(`/admin/courses/${courseId}`);
}

export async function moveModuleAction(courseId: number, moduleId: number, dir: -1 | 1) {
  await requireAdmin();
  await moveModule(courseId, moduleId, dir);
  revalidatePath(`/admin/courses/${courseId}`);
}

export type ImportState = { ok?: boolean; error?: string; modules?: number; lessons?: number };

/**
 * Adds the modules and lessons found in an uploaded course file (split in the admin's browser, checked again
 * here). They are added after the existing curriculum as reading lessons, so nothing already there changes.
 * With "both languages", the same text fills Arabic and English until a translation is written.
 */
export async function importCurriculumAction(courseId: number, _prev: ImportState, form: FormData): Promise<ImportState> {
  await requireAdmin();
  let plan: unknown;
  try {
    plan = JSON.parse(String(form.get("plan") ?? ""));
  } catch {
    return { error: "The split could not be read. Please choose the file again." };
  }
  const modules = sanitizePlan(plan);
  if (!modules) return { error: "Nothing to add, or the file is too big (at most 60 modules and 600 lessons at a time)." };
  const lang = s(form, "language") === "ar" ? "ar" : "en";
  const both = Boolean(form.get("both"));
  const pick = (text: string, side: "ar" | "en") => (side === lang || both ? text : "");
  let lessons = 0;
  for (const m of modules) {
    const { id } = await addModule(courseId, { titleEn: m.title, titleAr: m.title });
    for (const l of m.lessons) {
      await addLesson(id, { type: "article", titleEn: l.title, titleAr: l.title, bodyEn: pick(l.body, "en"), bodyAr: pick(l.body, "ar"), required: true, freePreview: false });
      lessons++;
    }
  }
  revalidatePath(`/admin/courses/${courseId}`);
  return { ok: true, modules: modules.length, lessons };
}

export async function grantAccessAction(userId: number, courseId: number) {
  const admin = await requireAdmin();
  await grantAccess(userId, courseId, admin.id);
  revalidatePath("/admin/students");
}

export async function revokeAccessAction(userId: number, courseId: number) {
  await requireAdmin();
  await revokeAccess(userId, courseId);
  revalidatePath("/admin/students");
}

export async function decideRequestAction(id: number, status: "approved" | "declined") {
  const admin = await requireAdmin();
  await decideSeatRequest(id, status, admin.id);
  revalidatePath("/admin/requests");
  revalidatePath("/admin/students");
}

export async function setInquiryHandledAction(id: number, handled: boolean) {
  await requireAdmin();
  await setInquiryHandled(id, handled);
  revalidatePath("/admin/inbox");
}

export async function finishReviewAction(attemptId: number, form: FormData) {
  const admin = await requireAdmin();
  const manual: Record<string, number> = {};
  for (const [k, v] of form.entries()) if (k.startsWith("points_")) manual[k.slice(7)] = Number(v) || 0;
  await finishReview(attemptId, manual, admin.id);
  revalidatePath("/admin/reviews");
  redirect("/admin/reviews");
}

// ---------- site content ----------


/** Saves the text of one section in both languages. A field equal to the default removes the override. */
export async function saveSiteTextAction(namespace: string, form: FormData) {
  await requireAdmin();
  const defaults = { en: flatten(enMessages as never), ar: flatten(arMessages as never) };
  for (const locale of ["en", "ar"] as const) {
    const byKey = new Map(defaults[locale].map((x) => [x.key, x.value]));
    for (const [field, raw] of form.entries()) {
      const [loc, key] = String(field).split("::");
      if (loc !== locale || !key?.startsWith(`${namespace}.`) || !byKey.has(key)) continue;
      const value = String(raw).slice(0, 4000);
      await setSiteText(locale, key, value.trim() === byKey.get(key)?.trim() ? "" : value);
    }
  }
  revalidatePath("/", "layout");
  revalidatePath("/admin/content/text");
}

export type CollectionSaveState = { ok?: boolean; count?: number; dropped?: number; error?: string; items?: Record<string, unknown>[]; savedAt?: number };

export async function saveCollectionAction(name: string, _prev: CollectionSaveState, form: FormData): Promise<CollectionSaveState> {
  await requireAdmin();
  if (!isCollection(name)) return { error: "Unknown list." };
  let raw: unknown;
  try {
    raw = JSON.parse(String(form.get("json") ?? "[]"));
  } catch {
    return { error: "The list could not be read. Reload the page and try again." };
  }
  const branchIds = name === "branches" ? undefined : (await getItems("branches")).map((b) => b.id);
  const items = sanitizeItems(name, raw, branchIds);
  await saveCollectionJson(name, items);
  revalidatePath("/", "layout");
  const sent = Array.isArray(raw) ? raw.length : 0;
  return { ok: true, count: items.length, dropped: Math.max(0, sent - items.length), items, savedAt: Date.now() };
}

export async function resetCollectionAction(name: string) {
  await requireAdmin();
  if (!isCollection(name)) return;
  await resetCollection(name);
  revalidatePath("/", "layout");
  redirect(`/admin/content/${name}`);
}



// ---------- job applications ----------

export async function setApplicationStatusAction(id: number, form: FormData) {
  await requireAdmin();
  const status = String(form.get("status") ?? "");
  if ((APPLICATION_STATUSES as readonly string[]).includes(status)) await setApplicationStatus(id, status as ApplicationStatus);
  revalidatePath("/admin/applications");
}

/** Removes the application and deletes its CV file from storage. */
export async function deleteApplicationAction(id: number) {
  await requireAdmin();
  const { storageKey } = await deleteApplication(id);
  if (storageKey) await files().remove(storageKey);
  revalidatePath("/admin/applications");
}

// ---------- coaching ----------

export async function decideCoachAction(userId: number, status: "approved" | "rejected") {
  await requireAdmin();
  await decideCoach(userId, status);
  revalidatePath("/admin/coaches");
}

/** Moves a client to another approved coach (or to Peak). */
export async function reassignClientAction(clientId: number, form: FormData) {
  await requireAdmin();
  const coachId = Number(form.get("coachId"));
  const coach = coachId ? await getUserById(coachId) : undefined;
  if (coach && (coach.role === "coach" || coach.role === "admin")) await linkClient(clientId, coachId);
  revalidatePath("/admin/coaches");
}

// ---------- data requests ----------

/** Deletes a member and their data when they ask by email. The admin types the member's email to confirm. */
export async function deleteMemberAction(userId: number, form: FormData) {
  await requireAdmin();
  const member = await getUserById(userId);
  if (!member || String(form.get("confirm") ?? "").trim().toLowerCase() !== member.email.toLowerCase()) return;
  await deleteAccount(userId);
  revalidatePath("/admin/students");
}

// ---------- backups ----------

export async function backupNowAction() {
  await requireAdmin();
  const res = await runBackup();
  redirect(res.ok ? `/admin/backups?done=${encodeURIComponent(res.key)}` : `/admin/backups?error=${encodeURIComponent(res.error)}`);
}
