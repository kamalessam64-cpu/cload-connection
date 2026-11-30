import { sendMail, siteUrl, type Mail } from "./mailer";

/**
 * Check-in alerts. On purpose they carry only a name and a link: no numbers, notes, photos or replies,
 * so nothing private sits in an inbox. The details open on the site after signing in.
 * Both languages are in every email because the site does not store a preferred language per person.
 */

const site = siteUrl;
const clean = (s: string) => s.replace(/[\r\n<>]/g, " ").trim().slice(0, 80);

export function checkinMail(coachEmail: string, clientName: string, clientId: number): Mail {
  const name = clean(clientName);
  const path = `coach/clients/${clientId}/checkins`;
  return {
    to: coachEmail,
    subject: `متابعة جديدة من ${name} | New check-in from ${name}`,
    text: [
      `أرسل ${name} متابعته الأسبوعية. افتحها على الموقع للاطلاع عليها والرد:`,
      `${site()}/ar/${path}`,
      "",
      `${name} sent their weekly check-in. Open it on the site to read it and reply:`,
      `${site()}/en/${path}`,
      "",
      "Peak Performers",
    ].join("\n"),
  };
}

export function replyMail(clientEmail: string, coachName: string): Mail {
  const name = clean(coachName);
  return {
    to: clientEmail,
    subject: `ردّ ${name} على متابعتك | ${name} replied to your check-in`,
    text: [
      `ردّ مدربك ${name} على متابعتك الأسبوعية. اقرأ الرد على الموقع:`,
      `${site()}/ar/train/checkin`,
      "",
      `Your coach ${name} replied to your weekly check-in. Read it on the site:`,
      `${site()}/en/train/checkin`,
      "",
      "Peak Performers",
    ].join("\n"),
  };
}

/** Sends quietly: the check-in or reply is saved either way, so a mail problem never blocks it. */
export const sendCoachingMail = (mail: Mail) => sendMail(mail);
