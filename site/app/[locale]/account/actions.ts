"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { deleteAccount } from "@/lib/account-data";
import { endSession, getCurrentUser, startSession } from "@/lib/auth";
import { hashPassword, validatePassword, verifyPassword } from "@/lib/auth-core";
import { clientIp } from "@/lib/client-ip";
import { attemptLogin } from "@/lib/login";
import { RULES, takeLimit } from "@/lib/rate-limit";
import { safeLocale, safeNext } from "@/lib/safe-redirect";
import { cleanPhone, text } from "@/lib/people";
import { sendMail } from "@/lib/mailer";
import { createResetToken, resetMail, resetPassword } from "@/lib/password-reset";
import { createUser, getUserByEmail } from "@/lib/repo";

/** values: what the person typed (never the password), so a failed sign-up does not empty the form. */
export type AuthState = { error?: "invalid" | "exists" | "weak" | "fields" | "phone" | "job" | "consent" | "busy"; values?: Record<string, string> };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function loginAction(_prev: AuthState, form: FormData): Promise<AuthState> {
  const locale = safeLocale(form.get("locale"));
  const email = String(form.get("email") ?? "");
  const password = String(form.get("password") ?? "");
  if (!email || !password) return { error: "fields" };
  const login = await attemptLogin(email, password);
  if (!login.ok) return { error: login.reason, values: { email } };
  await startSession(login.user.id);
  redirect(safeNext(form.get("next"), `/${locale}/account`));
}

export async function signupAction(_prev: AuthState, form: FormData): Promise<AuthState> {
  const locale = safeLocale(form.get("locale"));
  const name = String(form.get("name") ?? "").trim();
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  const phone = cleanPhone(form.get("phone"));
  const jobTitle = text(form.get("jobTitle"), 80);
  const values = { name, email, phone: String(form.get("phone") ?? ""), jobTitle, consent: form.get("consent") ? "on" : "", newsOk: form.get("newsOk") ? "on" : "" };
  if (!name || !EMAIL.test(email)) return { error: "fields", values };
  if (!phone) return { error: "phone", values };
  if (!jobTitle) return { error: "job", values };
  if (!validatePassword(password)) return { error: "weak", values };
  if (!form.get("consent")) return { error: "consent", values };
  if (!(await takeLimit([[`signup-ip:${clientIp(await headers())}`, RULES.signupIp], ["signup-site", RULES.signupSite]])).ok) return { error: "busy", values };
  if (await getUserByEmail(email)) return { error: "exists", values };
  const user = await createUser({ email, name: text(name, 120), phone, jobTitle, newsOk: Boolean(form.get("newsOk")), passwordHash: await hashPassword(password), role: "student" });
  await startSession(user.id);
  redirect(safeNext(form.get("next"), `/${locale}/account`));
}

export async function logoutAction(form: FormData): Promise<void> {
  const locale = safeLocale(form.get("locale"));
  await endSession();
  redirect(`/${locale}`);
}

// ---------- password reset ----------

export type ForgotState = { sent?: boolean; error?: "email" | "busy" };

/** Always answers "sent" for a well-formed email, so the form never reveals who has an account. */
export async function requestResetAction(_prev: ForgotState, form: FormData): Promise<ForgotState> {
  const email = String(form.get("email") ?? "").trim();
  if (!EMAIL.test(email)) return { error: "email" };
  if (!(await takeLimit([[`reset-ip:${clientIp(await headers())}`, RULES.resetIp], ["reset-site", RULES.resetSite]])).ok) return { error: "busy" };
  const user = await getUserByEmail(email);
  if (user) {
    const token = await createResetToken(user.id);
    if (token) await sendMail(resetMail(user.email, user.name, token));
  }
  return { sent: true };
}

export type ResetState = { error?: "link" | "weak" | "match" };

export async function resetPasswordAction(_prev: ResetState, form: FormData): Promise<ResetState> {
  const locale = String(form.get("locale") ?? "en") === "ar" ? "ar" : "en";
  const password = String(form.get("password") ?? "");
  if (!validatePassword(password)) return { error: "weak" };
  if (password !== String(form.get("confirm") ?? "")) return { error: "match" };
  const userId = await resetPassword(String(form.get("token") ?? ""), password);
  if (userId === null) return { error: "link" };
  await startSession(userId);
  redirect(`/${locale}/account?reset=1`);
}

// ---------- delete my account ----------

export type DeleteState = { error?: "password" | "confirm" | "admin" };

/** Deletes the signed-in account after the password and the word DELETE (or حذف) are typed. */
export async function deleteAccountAction(_prev: DeleteState, form: FormData): Promise<DeleteState> {
  const locale = String(form.get("locale") ?? "en") === "ar" ? "ar" : "en";
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/account`);
  if (!(await verifyPassword(String(form.get("password") ?? ""), user.passwordHash))) return { error: "password" };
  const word = String(form.get("confirm") ?? "").trim();
  if (word.toUpperCase() !== "DELETE" && word !== "حذف") return { error: "confirm" };
  const res = await deleteAccount(user.id);
  if (!res.ok) return { error: "admin" };
  await endSession();
  redirect(`/${locale}/account/deleted`);
}
