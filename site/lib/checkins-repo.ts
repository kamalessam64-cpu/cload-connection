import type { Row } from "@libsql/client";
import type { Checkin, CheckinData, CheckinPhoto } from "./checkins";
import { run } from "./repo/shared";

/** Storage for weekly check-ins. Callers check canCoach (coach) or ownership (client) first. */

const json = <T>(v: unknown, fallback: T): T => {
  try {
    return JSON.parse(String(v)) as T;
  } catch {
    return fallback;
  }
};

const toCheckin = (r: Row): Checkin => ({
  ...json<CheckinData>(r.data_json, { notes: "" }),
  id: Number(r.id),
  clientId: Number(r.client_id),
  week: String(r.week),
  photos: json<CheckinPhoto[]>(r.photos_json, []),
  videos: json<{ mediaId: number }[]>(r.videos_json, []),
  reply: String(r.reply),
  repliedAt: r.replied_at ? String(r.replied_at) : undefined,
  createdAt: String(r.created_at),
  updatedAt: String(r.updated_at),
});

export async function getCheckin(id: number): Promise<Checkin | undefined> {
  const r = (await run("SELECT * FROM checkins WHERE id = ?", [id])).rows[0];
  return r ? toCheckin(r) : undefined;
}

export async function checkinForWeek(clientId: number, week: string): Promise<Checkin | undefined> {
  const r = (await run("SELECT * FROM checkins WHERE client_id = ? AND week = ?", [clientId, week])).rows[0];
  return r ? toCheckin(r) : undefined;
}

/** Newest first. */
export async function listCheckins(clientId: number, limit = 52): Promise<Checkin[]> {
  return (await run("SELECT * FROM checkins WHERE client_id = ? ORDER BY week DESC LIMIT ?", [clientId, limit])).rows.map(toCheckin);
}

/**
 * Saves this week's check-in. Sending again in the same week updates it; a new photo replaces the old one
 * for the same pose. Returns the check-in, the photos it replaced (for the caller to delete), and whether it is new.
 */
export async function saveCheckin(clientId: number, week: string, data: CheckinData, newPhotos: CheckinPhoto[]): Promise<{ checkin: Checkin; replaced: number[]; created: boolean }> {
  const existing = await checkinForWeek(clientId, week);
  const poses = new Set(newPhotos.map((p) => p.pose));
  const replaced = (existing?.photos ?? []).filter((p) => poses.has(p.pose)).map((p) => p.mediaId);
  const photos = [...(existing?.photos ?? []).filter((p) => !poses.has(p.pose)), ...newPhotos];
  await run(
    `INSERT INTO checkins (client_id, week, data_json, photos_json) VALUES (?, ?, ?, ?)
     ON CONFLICT(client_id, week) DO UPDATE SET data_json = excluded.data_json, photos_json = excluded.photos_json, updated_at = CURRENT_TIMESTAMP`,
    [clientId, week, JSON.stringify(data), JSON.stringify(photos)],
  );
  return { checkin: (await checkinForWeek(clientId, week))!, replaced, created: !existing };
}

export async function replyToCheckin(id: number, coachId: number, reply: string) {
  await run("UPDATE checkins SET reply = ?, replied_by = ?, replied_at = CASE WHEN ? = '' THEN NULL ELSE CURRENT_TIMESTAMP END WHERE id = ?", [reply, coachId, reply, id]);
}

/** Which client a check-in photo or video belongs to (served only to that client, their coach and admins). */
export async function photoOwner(mediaId: number): Promise<number | undefined> {
  const like = `%"mediaId":${mediaId}%`;
  const rows = (await run("SELECT client_id, photos_json, videos_json FROM checkins WHERE photos_json LIKE ? OR videos_json LIKE ?", [like, like])).rows;
  const has = (v: unknown) => json<{ mediaId: number }[]>(v, []).some((p) => p.mediaId === mediaId);
  const r = rows.find((x) => has(x.photos_json) || has(x.videos_json));
  return r ? Number(r.client_id) : undefined;
}

export const VIDEOS_PER_WEEK = 2;

/** Adds a form-check video to the client's check-in for a week (creating an empty check-in if needed). */
export async function addCheckinVideo(clientId: number, week: string, mediaId: number): Promise<boolean> {
  let c = await checkinForWeek(clientId, week);
  if (!c) c = (await saveCheckin(clientId, week, { notes: "" }, [])).checkin;
  if (c.videos.length >= VIDEOS_PER_WEEK) return false;
  await run("UPDATE checkins SET videos_json = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", [JSON.stringify([...c.videos, { mediaId }]), c.id]);
  return true;
}

/** Removes a photo from the client's check-in. Returns true when it was theirs. */
export async function removeCheckinPhoto(clientId: number, mediaId: number): Promise<boolean> {
  for (const c of await listCheckins(clientId, 520)) {
    if (c.photos.some((p) => p.mediaId === mediaId)) {
      await run("UPDATE checkins SET photos_json = ? WHERE id = ?", [JSON.stringify(c.photos.filter((p) => p.mediaId !== mediaId)), c.id]);
      return true;
    }
    if (c.videos.some((v) => v.mediaId === mediaId)) {
      await run("UPDATE checkins SET videos_json = ? WHERE id = ?", [JSON.stringify(c.videos.filter((v) => v.mediaId !== mediaId)), c.id]);
      return true;
    }
  }
  return false;
}

/** Check-ins waiting for a reply, per client, for a coach's clients (all clients for admins). */
export async function unrepliedByClient(coachId: number | null): Promise<Map<number, number>> {
  const rows = (
    await run(
      `SELECT c.client_id, COUNT(*) AS n FROM checkins c JOIN coach_clients cc ON cc.client_id = c.client_id
       WHERE c.reply = '' ${coachId === null ? "" : "AND cc.coach_id = ?"} GROUP BY c.client_id`,
      coachId === null ? [] : [coachId],
    )
  ).rows;
  return new Map(rows.map((r) => [Number(r.client_id), Number(r.n)]));
}
