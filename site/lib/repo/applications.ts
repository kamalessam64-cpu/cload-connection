import type { Row } from "@libsql/client";
import { num, one, run } from "./shared";

export const APPLICATION_STATUSES = ["new", "reviewing", "shortlisted", "rejected", "hired"] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export type Application = {
  id: number;
  jobId: string;
  jobTitle: string;
  name: string;
  email: string;
  phone: string;
  currentRole: string;
  city: string;
  experienceYears?: number;
  link: string;
  certifications: string;
  message: string;
  cvMediaId?: number;
  status: ApplicationStatus;
  locale: string;
  createdAt: string;
};

const toApplication = (r: Row): Application => ({
  id: Number(r.id),
  jobId: String(r.job_id),
  jobTitle: String(r.job_title),
  name: String(r.name),
  email: String(r.email),
  phone: String(r.phone),
  currentRole: String(r.current_role),
  city: String(r.city),
  experienceYears: num(r.experience_years),
  link: String(r.link),
  certifications: String(r.certifications),
  message: String(r.message),
  cvMediaId: num(r.cv_media_id),
  status: (APPLICATION_STATUSES as readonly string[]).includes(String(r.status)) ? (r.status as ApplicationStatus) : "new",
  locale: String(r.locale),
  createdAt: String(r.created_at),
});

export type ApplicationInput = Omit<Application, "id" | "status" | "createdAt">;

export async function createApplication(a: ApplicationInput): Promise<Application> {
  const res = await run(
    `INSERT INTO job_applications (job_id, job_title, name, email, phone, current_role, city, experience_years, link, certifications, message, cv_media_id, locale)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [a.jobId, a.jobTitle, a.name, a.email, a.phone, a.currentRole, a.city, a.experienceYears ?? null, a.link, a.certifications, a.message, a.cvMediaId ?? null, a.locale],
  );
  return toApplication((await one("SELECT * FROM job_applications WHERE id = ?", [Number(res.lastInsertRowid)]))!);
}

export async function listApplications(): Promise<Application[]> {
  return (await run("SELECT * FROM job_applications ORDER BY id DESC")).rows.map(toApplication);
}

export async function countNewApplications(): Promise<number> {
  return Number((await one("SELECT COUNT(*) AS n FROM job_applications WHERE status = 'new'"))?.n ?? 0);
}

export async function setApplicationStatus(id: number, status: ApplicationStatus) {
  await run("UPDATE job_applications SET status = ? WHERE id = ?", [status, id]);
}

/** Deletes the application and its CV file, for data-deletion requests or once a role is closed. */
export async function deleteApplication(id: number): Promise<{ storageKey?: string }> {
  const r = await one("SELECT cv_media_id FROM job_applications WHERE id = ?", [id]);
  if (!r) return {};
  let storageKey: string | undefined;
  if (r.cv_media_id) {
    const m = await one("SELECT storage_key FROM media WHERE id = ?", [Number(r.cv_media_id)]);
    storageKey = m ? String(m.storage_key) : undefined;
    await run("DELETE FROM media WHERE id = ?", [Number(r.cv_media_id)]);
  }
  await run("DELETE FROM job_applications WHERE id = ?", [id]);
  return { storageKey };
}
