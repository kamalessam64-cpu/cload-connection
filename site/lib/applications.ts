import { EMAIL, cleanPhone, text } from "./people";

export type ApplicationFields = {
  name: string;
  email: string;
  phone: string;
  currentRole: string;
  city: string;
  experienceYears?: number;
  link: string;
  certifications: string;
  message: string;
};

export type FieldError = "name" | "email" | "phone" | "currentRole" | "city" | "experienceYears" | "link" | "cv" | "consent";

/** Checks an application form. Returns the clean fields, or the list of fields to fix. */
export function checkApplication(get: (k: string) => unknown): { ok: true; data: ApplicationFields } | { ok: false; errors: FieldError[] } {
  const errors: FieldError[] = [];
  const name = text(get("name"), 120);
  const email = text(get("email"), 200).toLowerCase();
  const phone = cleanPhone(get("phone"));
  const currentRole = text(get("currentRole"), 120);
  const city = text(get("city"), 80);
  const yearsRaw = text(get("experienceYears"), 4);
  const years = yearsRaw === "" ? undefined : Number(yearsRaw);
  let link = text(get("link"), 300);
  if (link && !/^https?:\/\//i.test(link)) link = `https://${link}`;

  if (name.length < 2) errors.push("name");
  if (!EMAIL.test(email)) errors.push("email");
  if (!phone) errors.push("phone");
  if (!currentRole) errors.push("currentRole");
  if (!city) errors.push("city");
  if (years !== undefined && (!Number.isInteger(years) || years < 0 || years > 60)) errors.push("experienceYears");
  if (link) {
    try {
      const u = new URL(link);
      if (u.protocol !== "https:" && u.protocol !== "http:") errors.push("link");
    } catch {
      errors.push("link");
    }
  }
  if (!get("consent")) errors.push("consent");
  if (errors.length) return { ok: false, errors };
  return {
    ok: true,
    data: { name, email, phone: phone!, currentRole, city, experienceYears: years, link, certifications: text(get("certifications"), 500), message: String(get("message") ?? "").trim().slice(0, 3000) },
  };
}
