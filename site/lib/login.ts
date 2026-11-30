import { headers } from "next/headers";
import { verifyPassword } from "./auth-core";
import { clientIp } from "./client-ip";
import { RULES, takeLimit, withPasswordSlot, type Check } from "./rate-limit";
import { getUserByEmail, type User } from "./repo";

export type LoginResult = { ok: true; user: User } | { ok: false; reason: "invalid" | "busy" };

/**
 * Checks an email and password, limiting wrong guesses by address, by address and account together, and by
 * account from anywhere. An attempt is counted before the password is checked, so a burst sent all at once
 * is limited too; a correct sign-in takes its count back.
 */
export async function attemptLogin(rawEmail: string, password: string, adminOnly = false): Promise<LoginResult> {
  const email = rawEmail.trim().toLowerCase().slice(0, 200);
  if (password.length > 200) return { ok: false, reason: "invalid" };
  const ip = clientIp(await headers());
  const checks: Check[] = [
    [`login-ip:${ip}`, RULES.loginIp],
    [`login-pair:${ip}|${email}`, RULES.loginPair],
    [`login-account:${email}`, RULES.loginAccount],
  ];
  const slot = await takeLimit(checks);
  if (!slot.ok) return { ok: false, reason: "busy" };
  const user = await getUserByEmail(email);
  if (!user || (adminOnly && user.role !== "admin")) return { ok: false, reason: "invalid" };
  const ok = await withPasswordSlot(() => verifyPassword(password, user.passwordHash));
  if (ok === null) {
    await slot.release();
    return { ok: false, reason: "busy" };
  }
  if (!ok) return { ok: false, reason: "invalid" };
  await slot.release();
  return { ok: true, user };
}
