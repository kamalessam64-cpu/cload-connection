import { branches as defaultBranches } from "@/content/branches";
import { cleanPhone } from "@/lib/people";

export type InquiryInput = {
  name: string;
  email: string;
  /** Optional; when given it must be a real phone number. */
  phone?: string;
  branch: string;
  message: string;
  website?: string;
};

export type InquiryRow = Omit<InquiryInput, "website">;

export type InquiryResult = { ok: true } | { ok: false; reason: "invalid" | "unavailable" };

export type Dedupe = { check: (key: string) => boolean };

/** Returns true the first time a key is seen inside the window, false afterwards. */
export function createDedupe(windowMs: number, now: () => number = Date.now): Dedupe {
  const seen = new Map<string, number>();
  return {
    check(key) {
      const t = now();
      for (const [k, at] of seen) if (t - at >= windowMs) seen.delete(k);
      if (seen.has(key)) return false;
      seen.set(key, t);
      return true;
    },
  };
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function clean(input: InquiryInput, branchIds: string[]): InquiryRow | null {
  const name = String(input.name ?? "").trim();
  const email = String(input.email ?? "").trim().toLowerCase();
  const message = String(input.message ?? "").trim();
  const branch = input.branch;
  if (!name || name.length > 120) return null;
  if (!EMAIL.test(email) || email.length > 200) return null;
  if (!message || message.length > 4000) return null;
  if (!branchIds.includes(branch)) return null;
  const rawPhone = String(input.phone ?? "").trim();
  const phone = rawPhone ? cleanPhone(rawPhone) : undefined;
  if (phone === null) return null;
  return phone ? { name, email, phone, branch, message } : { name, email, branch, message };
}

export async function submitInquiry(
  input: InquiryInput,
  deps: {
    insert: (row: InquiryRow) => Promise<void>;
    notify: (row: InquiryRow) => Promise<void>;
    seen: Dedupe;
    /** Current branch ids; defaults to the starting branches. */
    branches?: string[];
  },
): Promise<InquiryResult> {
  if (input.website) return { ok: true };

  const row = clean(input, deps.branches ?? defaultBranches.map((b) => b.slug));
  if (!row) return { ok: false, reason: "invalid" };

  if (!deps.seen.check(`${row.email}|${row.message}`)) return { ok: true };

  try {
    await deps.insert(row);
  } catch {
    return { ok: false, reason: "unavailable" };
  }

  // The inquiry is already stored; a failed email must not turn into a failed submit.
  try {
    await deps.notify(row);
  } catch {
    /* owner still sees the row in the inquiries table */
  }
  return { ok: true };
}
