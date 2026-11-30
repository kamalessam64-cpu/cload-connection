import type { InValue } from "@libsql/client";
import { ensureBooted } from "./boot";
import { headCoachId } from "./coaching-repo";
import { db } from "./db";
import { deleteMedia, getMedia } from "./repo";
import { files } from "./storage";

/**
 * A person's own data: download a copy, or delete the account and everything tied to it.
 * Messages and job applications sent to Peak are business records kept by email; an admin removes those on request.
 */

async function run(sql: string, args: InValue[] = []) {
  await ensureBooted();
  return (await db()).execute({ sql, args });
}
const rows = async (sql: string, args: InValue[]) => (await run(sql, args)).rows.map((r) => ({ ...r }));

/** Tables that belong to one person, with the column that points at them. */
const OWN: [table: string, column: string][] = [
  ["enrollments", "user_id"],
  ["progress", "user_id"],
  ["lesson_watch", "user_id"],
  ["seat_requests", "user_id"],
  ["exam_attempts", "user_id"],
  ["exam_sessions", "user_id"],
  ["certificates", "user_id"],
  ["article_attempts", "user_id"],
  ["article_sessions", "user_id"],
  ["article_certificates", "user_id"],
  ["event_registrations", "user_id"],
  ["coach_clients", "client_id"],
  ["intakes", "client_id"],
  ["programs", "client_id"],
  ["workout_logs", "client_id"],
  ["nutrition_plans", "client_id"],
  ["food_logs", "client_id"],
  ["checkins", "client_id"],
  ["coach_profiles", "user_id"],
  ["password_resets", "user_id"],
];
const SECRET_COLUMNS = new Set(["password_hash", "token_hash"]);

/** Everything stored about a person, as plain JSON (no password or reset codes). */
export async function exportUserData(userId: number): Promise<Record<string, unknown>> {
  const user = (await rows("SELECT * FROM users WHERE id = ?", [userId]))[0];
  if (!user) return {};
  const strip = (r: Record<string, unknown>) => Object.fromEntries(Object.entries(r).filter(([k]) => !SECRET_COLUMNS.has(k)));
  const out: Record<string, unknown> = { exportedAt: new Date().toISOString(), account: strip(user) };
  for (const [table, column] of OWN) {
    if (table === "password_resets") continue;
    const list = await rows(`SELECT * FROM ${table} WHERE ${column} = ?`, [userId]);
    if (list.length) out[table] = list.map(strip);
  }
  const uploads = await rows("SELECT id, kind, original_name, mime, size, created_at FROM media WHERE created_by = ?", [userId]);
  if (uploads.length) out.uploads = uploads;
  return out;
}

/** Media ids of a client's check-in photos and videos. */
async function checkinMediaIds(clientId: number): Promise<number[]> {
  const ids: number[] = [];
  for (const r of await rows("SELECT photos_json, videos_json FROM checkins WHERE client_id = ?", [clientId])) {
    for (const col of ["photos_json", "videos_json"]) {
      try {
        for (const p of JSON.parse(String(r[col] ?? "[]")) as { mediaId: number }[]) ids.push(Number(p.mediaId));
      } catch {}
    }
  }
  return ids;
}

export async function removeMediaFile(id: number) {
  const m = await getMedia(id);
  if (!m) return;
  await files().remove(m.storageKey).catch(() => {});
  await deleteMedia(id);
}

export type DeleteResult = { ok: true; filesRemoved: number } | { ok: false; reason: "missing" | "admin" };

/**
 * Deletes an account and its data. Photo and video files are removed from storage, not only unlinked.
 * A coach's clients (and their programs, plans and the coach's own exercises and foods those use) move to
 * Peak's head coach, so no client loses their training. The admin account cannot be deleted this way.
 */
export async function deleteAccount(userId: number): Promise<DeleteResult> {
  const user = (await rows("SELECT id, role FROM users WHERE id = ?", [userId]))[0];
  if (!user) return { ok: false, reason: "missing" };
  if (user.role === "admin") return { ok: false, reason: "admin" };

  if (user.role === "coach") {
    const head = await headCoachId();
    if (head !== undefined) {
      await run("UPDATE coach_clients SET coach_id = ? WHERE coach_id = ?", [head, userId]);
      await run("UPDATE programs SET coach_id = ? WHERE coach_id = ? AND client_id IS NOT NULL", [head, userId]);
      await run("UPDATE nutrition_plans SET coach_id = ? WHERE coach_id = ?", [head, userId]);
      await run("UPDATE custom_exercises SET coach_id = ? WHERE coach_id = ?", [head, userId]);
      await run("UPDATE custom_foods SET coach_id = ? WHERE coach_id = ?", [head, userId]);
      await run("UPDATE exercise_media SET coach_id = ? WHERE coach_id = ? AND exercise_id NOT IN (SELECT exercise_id FROM exercise_media WHERE coach_id = ?)", [head, userId, head]);
      await run("UPDATE media SET created_by = ? WHERE created_by = ? AND kind IN ('video', 'image')", [head, userId]);
    }
    await run("DELETE FROM exercise_media WHERE coach_id = ?", [userId]);
    await run("DELETE FROM programs WHERE coach_id = ? AND client_id IS NULL", [userId]);
  }

  const media = await checkinMediaIds(userId);
  for (const id of media) await removeMediaFile(id);
  for (const [table, column] of OWN) await run(`DELETE FROM ${table} WHERE ${column} = ?`, [userId]);
  await run("UPDATE exam_attempts SET reviewed_by = NULL WHERE reviewed_by = ?", [userId]);
  await run("UPDATE checkins SET replied_by = NULL WHERE replied_by = ?", [userId]);
  await run("DELETE FROM users WHERE id = ?", [userId]);
  return { ok: true, filesRemoved: media.length };
}
