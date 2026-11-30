import type { Row } from "@libsql/client";
import { one, run, str } from "./shared";

export type Inquiry = { id: number; name: string; email: string; phone?: string; branch: string; message: string; handled: boolean; createdAt: string };

const toInquiry = (r: Row): Inquiry => ({
  id: Number(r.id),
  name: String(r.name),
  email: String(r.email),
  phone: str(r.phone),
  branch: String(r.branch),
  message: String(r.message),
  handled: Boolean(Number(r.handled)),
  createdAt: String(r.created_at),
});

export async function createInquiry(i: { name: string; email: string; phone?: string; branch: string; message: string }): Promise<Inquiry> {
  const res = await run("INSERT INTO inquiries (name, email, phone, branch, message) VALUES (?, ?, ?, ?, ?)", [i.name, i.email, i.phone || null, i.branch, i.message]);
  return toInquiry((await one("SELECT * FROM inquiries WHERE id = ?", [Number(res.lastInsertRowid)]))!);
}

export async function listInquiries(): Promise<Inquiry[]> {
  return (await run("SELECT * FROM inquiries ORDER BY id DESC")).rows.map(toInquiry);
}

export async function setInquiryHandled(id: number, handled: boolean) {
  await run("UPDATE inquiries SET handled = ? WHERE id = ?", [handled ? 1 : 0, id]);
}

export async function countOpenInquiries(): Promise<number> {
  return Number((await one("SELECT COUNT(*) AS n FROM inquiries WHERE handled = 0"))?.n ?? 0);
}
