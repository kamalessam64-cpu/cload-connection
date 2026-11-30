import type { ApplyCopy } from "@/components/careers/ApplicationForm";

type T = ((key: string) => string) & { raw: (key: string) => unknown };

/** The application form's labels, from the "careers.form" messages. */
export function applyCopy(t: T): ApplyCopy {
  const keys = [
    "name", "email", "phone", "currentRole", "city", "experienceYears", "link", "linkHint", "certifications", "message",
    "cv", "cvHint", "cvChoose", "consent", "privacy", "send", "sending", "sent", "fix", "busy", "closed", "required", "optional",
  ] as const;
  const copy = Object.fromEntries(keys.map((k) => [k, t(`form.${k}`)])) as Omit<ApplyCopy, "errors">;
  return { ...copy, errors: t.raw("form.errors") as Record<string, string> };
}
