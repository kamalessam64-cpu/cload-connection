import { Resend } from "resend";
import type { InquiryRow } from "./inquiries";

export async function notifyOwner(row: InquiryRow): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  const to = process.env.OWNER_EMAIL;
  if (!key || !to) throw new Error("email not configured");
  const resend = new Resend(key);
  const { error } = await resend.emails.send({
    from: process.env.MAIL_FROM ?? "Peak Performers <onboarding@resend.dev>",
    to,
    replyTo: row.email,
    subject: `New inquiry: ${row.branch}`,
    text: `${row.name} <${row.email}>\nBranch: ${row.branch}\n\n${row.message}`,
  });
  if (error) throw new Error(error.message);
}

/** Tells the owner about a new job application. The CV stays on the site; the email only links to the admin page. */
export async function notifyApplication(a: { name: string; email: string; phone: string; jobTitle: string; id: number }): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  const to = process.env.OWNER_EMAIL;
  if (!key || !to) return;
  const resend = new Resend(key);
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  await resend.emails.send({
    from: process.env.MAIL_FROM ?? "Peak Performers <onboarding@resend.dev>",
    to,
    replyTo: a.email,
    subject: `New application: ${a.jobTitle || "General application"}`,
    text: `${a.name} <${a.email}> ${a.phone}\n\nOpen it in admin: ${site}/admin/applications`,
  });
}
