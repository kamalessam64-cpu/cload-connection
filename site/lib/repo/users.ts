import type { Row } from "@libsql/client";
import { one, run, str } from "./shared";

/** admin: Peak (also coaches); coach: an approved coach; student: everyone else. */
export type Role = "admin" | "coach" | "student";

export type User = { id: number; email: string; name: string; role: Role; passwordHash: string; createdAt: string; phone?: string; jobTitle?: string; newsOk: boolean; /** raised to sign the person out everywhere */ sessionVersion: number };

const toUser = (r: Row): User => ({
  id: Number(r.id),
  email: String(r.email),
  name: String(r.name),
  role: r.role === "admin" ? "admin" : r.role === "coach" ? "coach" : "student",
  passwordHash: String(r.password_hash),
  createdAt: String(r.created_at),
  phone: str(r.phone),
  jobTitle: str(r.job_title),
  newsOk: Boolean(Number(r.news_ok ?? 0)),
  sessionVersion: Number(r.session_version ?? 0),
});

export async function createUser(u: { email: string; name: string; passwordHash: string; role: Role; phone?: string; jobTitle?: string; newsOk?: boolean }): Promise<User> {
  const email = u.email.trim().toLowerCase();
  const res = await run("INSERT INTO users (email, name, password_hash, role, phone, job_title, news_ok) VALUES (?, ?, ?, ?, ?, ?, ?)", [
    email, u.name.trim(), u.passwordHash, u.role, u.phone ?? null, u.jobTitle ?? null, u.newsOk ? 1 : 0,
  ]);
  return (await getUserById(Number(res.lastInsertRowid)))!;
}

export async function getUserById(id: number): Promise<User | undefined> {
  const r = await one("SELECT * FROM users WHERE id = ?", [id]);
  return r ? toUser(r) : undefined;
}

export async function getUserByEmail(email: string): Promise<User | undefined> {
  const r = await one("SELECT * FROM users WHERE email = ?", [email.trim().toLowerCase()]);
  return r ? toUser(r) : undefined;
}

export async function listUsers(): Promise<User[]> {
  return (await run("SELECT * FROM users ORDER BY created_at DESC, id DESC")).rows.map(toUser);
}
