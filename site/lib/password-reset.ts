import { createHash, randomBytes } from "node:crypto";
import { hashPassword } from "./auth-core";
import { siteUrl, type Mail } from "./mailer";
import { run } from "./repo/shared";

/**
 * Password reset by email. The link holds a random code; only its SHA-256 is stored, it works once,
 * for one hour, and a new password signs the person out on every device.
 */

export const RESET_MINUTES = 60;
const PER_HOUR = 3;

const sha = (s: string) => createHash("sha256").update(s).digest("hex");

/** A new reset code for a user, or null when they already asked several times in the last hour. */
export async function createResetToken(userId: number, now = new Date()): Promise<string | null> {
  const hourAgo = new Date(now.getTime() - 3600_000).toISOString();
  const recent = Number((await run("SELECT COUNT(*) AS n FROM password_resets WHERE user_id = ? AND created_at >= ?", [userId, hourAgo])).rows[0].n);
  if (recent >= PER_HOUR) return null;
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(now.getTime() + RESET_MINUTES * 60_000).toISOString();
  await run("INSERT INTO password_resets (user_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?)", [userId, sha(token), expires, now.toISOString()]);
  return token;
}

/** Whose code this is, if it is still unused and not expired (does not use it up). */
export async function checkResetToken(token: string, now = new Date()): Promise<number | null> {
  if (!/^[A-Za-z0-9_-]{40,60}$/.test(token)) return null;
  const r = (await run("SELECT user_id, expires_at, used_at FROM password_resets WHERE token_hash = ?", [sha(token)])).rows[0];
  if (!r || r.used_at || String(r.expires_at) < now.toISOString()) return null;
  return Number(r.user_id);
}

/**
 * Sets the new password with a valid code: the code and any other open codes are used up, and the
 * session version goes up so every existing sign-in ends. Returns the user id, or null for a bad code.
 */
export async function resetPassword(token: string, password: string, now = new Date()): Promise<number | null> {
  const userId = await checkResetToken(token, now);
  if (userId === null) return null;
  // mark used first, only if still unused, so the same link cannot be used twice at once
  const used = await run("UPDATE password_resets SET used_at = ? WHERE token_hash = ? AND used_at IS NULL", [now.toISOString(), sha(token)]);
  if (used.rowsAffected !== 1) return null;
  await run("UPDATE password_resets SET used_at = ? WHERE user_id = ? AND used_at IS NULL", [now.toISOString(), userId]);
  await run("UPDATE users SET password_hash = ?, session_version = session_version + 1 WHERE id = ?", [await hashPassword(password), userId]);
  return userId;
}

export function resetMail(to: string, name: string, token: string): Mail {
  const first = name.replace(/[\r\n<>]/g, " ").trim().split(" ")[0].slice(0, 40);
  const link = (lang: string) => `${siteUrl()}/${lang}/account/reset?token=${token}`;
  return {
    to,
    subject: "إعادة تعيين كلمة المرور | Reset your Peak Performers password",
    text: [
      `مرحبًا ${first}،`,
      `لإعادة تعيين كلمة المرور افتح هذا الرابط خلال ساعة واحدة. يعمل الرابط مرة واحدة فقط:`,
      link("ar"),
      "إذا لم تطلب ذلك فتجاهل هذه الرسالة، ولن يتغير شيء.",
      "",
      `Hi ${first},`,
      "To reset your password, open this link within one hour. It works once:",
      link("en"),
      "If you did not ask for this, ignore this email and nothing will change.",
      "",
      "Peak Performers",
    ].join("\n"),
  };
}
