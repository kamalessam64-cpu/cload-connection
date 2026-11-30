import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { Resend } from "resend";
import { SITE_URL } from "./seo";

export type Mail = { to: string; subject: string; text: string };

/**
 * Sends one email. With RESEND_API_KEY it goes through Resend. Without it, and when PEAK_MAIL_OUTBOX is set
 * (only ever set for tests and local runs), the email is written to that folder as a JSON file to read back.
 * Never throws: whatever triggered the email is saved either way.
 */
export async function sendMail(mail: Mail): Promise<boolean> {
  if (!mail.to) return false;
  const key = process.env.RESEND_API_KEY;
  if (key) {
    try {
      const { error } = await new Resend(key).emails.send({ from: process.env.MAIL_FROM ?? "Peak Performers <onboarding@resend.dev>", ...mail });
      return !error;
    } catch {
      return false;
    }
  }
  const outbox = process.env.PEAK_MAIL_OUTBOX;
  if (outbox) {
    const dir = resolve(/*turbopackIgnore: true*/ outbox);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.json`), JSON.stringify(mail));
    return true;
  }
  return false;
}

/** The site address for links in emails (always absolute, so links work from any inbox). */
export const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL || SITE_URL).replace(/\/$/, "");
