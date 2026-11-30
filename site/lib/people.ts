import { createHash } from "node:crypto";

/**
 * Rules for the personal data the site collects: sign-ups, job applications and visit statistics.
 * Collect only what is needed, check it on the server, and never store raw IP addresses.
 */

export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Keeps a leading + and the digits. Valid numbers have 8 to 15 digits (E.164 allows up to 15). */
export function cleanPhone(raw: unknown): string | null {
  const s = String(raw ?? "").trim();
  if (!s || s.length > 30 || /[^\d\s+().-]/.test(s)) return null;
  const digits = s.replace(/\D/g, "");
  if (digits.length < 8 || digits.length > 15) return null;
  return (s.startsWith("+") ? "+" : "") + digits;
}

export const text = (v: unknown, max: number) => String(v ?? "").trim().replace(/\s+/g, " ").slice(0, max);

/** Suggestions shown under the job title box; people can still type anything. */
export const JOB_TITLES = ["coach", "personalTrainer", "athlete", "physio", "student", "gymManager", "hr", "other"] as const;

// ---------- CSV export ----------

/** A spreadsheet-safe cell: quoted, and formulas neutralised so a name like =HYPERLINK(...) cannot run in Excel. */
export function csvCell(v: unknown): string {
  let s = v === null || v === undefined ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

/** UTF-8 with a byte order mark so Excel shows Arabic names correctly. */
export function toCsv(headers: string[], rows: unknown[][]): string {
  return "﻿" + [headers, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
}

// ---------- visits ----------

const BOTS = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|headless|lighthouse|monitor|curl|wget|python|axios|node-fetch/i;

export const isBot = (ua: string) => !ua || BOTS.test(ua);

export function deviceOf(ua: string): "phone" | "tablet" | "desktop" {
  if (/ipad|tablet|(android(?!.*mobile))/i.test(ua)) return "tablet";
  if (/mobi|iphone|android/i.test(ua)) return "phone";
  return "desktop";
}

/**
 * A daily visitor id: the same person on the same day gives the same id, but it changes every day
 * and cannot be turned back into an IP address. No cookies are used.
 */
export function visitorId(secret: string, day: string, ip: string, ua: string): string {
  return createHash("sha256").update(`${secret}|${day}|${ip}|${ua}`).digest("hex").slice(0, 16);
}

/** Only the host of the referring site is kept, never the full address (it can contain personal data). */
export function referrerHost(raw: unknown, ownHost: string): string {
  try {
    const u = new URL(String(raw ?? ""));
    const host = u.hostname.replace(/^www\./, "");
    if (!host || host === ownHost.replace(/^www\./, "")) return "";
    return host.slice(0, 120);
  } catch {
    return "";
  }
}

/** Site paths only, without query strings, ids kept as they are. */
export function cleanPath(raw: unknown): string | null {
  const s = String(raw ?? "");
  if (!s.startsWith("/") || s.startsWith("//") || s.length > 300) return null;
  const path = s.split(/[?#]/)[0];
  if (path.startsWith("/admin") || path.startsWith("/api")) return null;
  return path;
}

// ---------- CV files ----------

export const CV_MAX_BYTES = 5 * 1024 * 1024;

/** Checks the file's first bytes, not just its name: PDF, Word (.doc) or Word (.docx). */
export function cvType(head: Uint8Array): { ext: string; mime: string } | null {
  const b = (i: number) => head[i];
  if (b(0) === 0x25 && b(1) === 0x50 && b(2) === 0x44 && b(3) === 0x46) return { ext: ".pdf", mime: "application/pdf" };
  if (b(0) === 0x50 && b(1) === 0x4b && b(2) === 0x03 && b(3) === 0x04) return { ext: ".docx", mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" };
  if (b(0) === 0xd0 && b(1) === 0xcf && b(2) === 0x11 && b(3) === 0xe0) return { ext: ".doc", mime: "application/msword" };
  return null;
}
