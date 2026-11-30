import { one, run } from "./shared";

export type RegisterResult = "registered" | "already" | "full";

/** Registers one seat. The seat check and the insert are one statement, so two people cannot take the last seat. */
export async function registerForEvent(userId: number, eventId: string, seats: number | null): Promise<RegisterResult> {
  if (await isRegistered(userId, eventId)) return "already";
  const res = await run(
    `INSERT OR IGNORE INTO event_registrations (event_id, user_id)
     SELECT ?, ? WHERE ? IS NULL OR (SELECT COUNT(*) FROM event_registrations WHERE event_id = ?) < ?`,
    [eventId, userId, seats, eventId, seats],
  );
  if (res.rowsAffected > 0) return "registered";
  return (await isRegistered(userId, eventId)) ? "already" : "full";
}

export async function cancelRegistration(userId: number, eventId: string) {
  await run("DELETE FROM event_registrations WHERE user_id = ? AND event_id = ?", [userId, eventId]);
}

export async function isRegistered(userId: number, eventId: string): Promise<boolean> {
  return Boolean(await one("SELECT 1 FROM event_registrations WHERE user_id = ? AND event_id = ?", [userId, eventId]));
}

export async function registrationCounts(): Promise<Record<string, number>> {
  const rows = (await run("SELECT event_id, COUNT(*) AS n FROM event_registrations GROUP BY event_id")).rows;
  return Object.fromEntries(rows.map((r) => [String(r.event_id), Number(r.n)]));
}

export async function myRegistrations(userId: number): Promise<string[]> {
  return (await run("SELECT event_id FROM event_registrations WHERE user_id = ?", [userId])).rows.map((r) => String(r.event_id));
}

export type Registration = { eventId: string; userName: string; userEmail: string; createdAt: string };

export async function listRegistrations(): Promise<Registration[]> {
  return (
    await run(
      `SELECT r.event_id, r.created_at, u.name, u.email FROM event_registrations r JOIN users u ON u.id = r.user_id ORDER BY r.event_id, r.id`,
    )
  ).rows.map((r) => ({ eventId: String(r.event_id), userName: String(r.name), userEmail: String(r.email), createdAt: String(r.created_at) }));
}
