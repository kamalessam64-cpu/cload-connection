import type { Row } from "@libsql/client";
import { grantAccess } from "./progress";
import { one, run, str } from "./shared";

export type SeatStatus = "pending" | "approved" | "declined";

export type SeatRequest = {
  id: number;
  userId: number;
  courseId: number;
  status: SeatStatus;
  note: string;
  createdAt: string;
  userName?: string;
  userEmail?: string;
  courseTitle?: string;
};

const toSeat = (r: Row): SeatRequest => ({
  id: Number(r.id),
  userId: Number(r.user_id),
  courseId: Number(r.course_id),
  status: (["approved", "declined"].includes(String(r.status)) ? String(r.status) : "pending") as SeatStatus,
  note: String(r.note ?? ""),
  createdAt: String(r.created_at),
  userName: str(r.user_name),
  userEmail: str(r.user_email),
  courseTitle: str(r.course_title),
});

/** One request per student and course. Asking again reopens a declined request. */
export async function requestSeat(userId: number, courseId: number, note: string): Promise<SeatRequest> {
  const existing = await getSeatRequest(userId, courseId);
  if (existing && existing.status !== "declined") return existing;
  if (existing) {
    await run("UPDATE seat_requests SET status = 'pending', note = ?, decided_by = NULL WHERE id = ?", [note.slice(0, 1000), existing.id]);
  } else {
    await run("INSERT INTO seat_requests (user_id, course_id, note) VALUES (?, ?, ?)", [userId, courseId, note.slice(0, 1000)]);
  }
  return (await getSeatRequest(userId, courseId))!;
}

export async function getSeatRequest(userId: number, courseId: number): Promise<SeatRequest | undefined> {
  const r = await one("SELECT * FROM seat_requests WHERE user_id = ? AND course_id = ?", [userId, courseId]);
  return r ? toSeat(r) : undefined;
}

export async function listSeatRequests(): Promise<SeatRequest[]> {
  return (
    await run(
      `SELECT s.*, u.name AS user_name, u.email AS user_email, c.title_en AS course_title
       FROM seat_requests s JOIN users u ON u.id = s.user_id JOIN courses c ON c.id = s.course_id
       ORDER BY CASE s.status WHEN 'pending' THEN 0 ELSE 1 END, s.id DESC`,
    )
  ).rows.map(toSeat);
}

export async function countPendingRequests(): Promise<number> {
  return Number((await one("SELECT COUNT(*) AS n FROM seat_requests WHERE status = 'pending'"))?.n ?? 0);
}

export async function decideSeatRequest(id: number, status: "approved" | "declined", adminId: number) {
  const r = await one("SELECT * FROM seat_requests WHERE id = ?", [id]);
  if (!r) return;
  await run("UPDATE seat_requests SET status = ?, decided_by = ? WHERE id = ?", [status, adminId, id]);
  if (status === "approved") await grantAccess(Number(r.user_id), Number(r.course_id), adminId);
}
