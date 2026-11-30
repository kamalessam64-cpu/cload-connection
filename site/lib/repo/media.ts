import { one, run } from "./shared";

/** demo: a coach's exercise clip; checkin-video: a client's form-check video. Both are private. */
export type MediaRow = { id: number; kind: "video" | "file" | "image" | "cv" | "checkin" | "demo" | "checkin-video"; originalName: string; mime: string; size: number; storageKey: string; createdBy?: number };

export async function createMedia(m: { kind: MediaRow["kind"]; originalName: string; mime: string; size: number; storageKey: string; createdBy: number | null }) {
  const res = await run("INSERT INTO media (kind, original_name, mime, size, storage_key, created_by) VALUES (?, ?, ?, ?, ?, ?)", [
    m.kind, m.originalName, m.mime, m.size, m.storageKey, m.createdBy,
  ]);
  return { id: Number(res.lastInsertRowid) };
}

export async function getMedia(id: number): Promise<MediaRow | undefined> {
  const r = await one("SELECT * FROM media WHERE id = ?", [id]);
  return r
    ? { id: Number(r.id), kind: r.kind as MediaRow["kind"], originalName: String(r.original_name), mime: String(r.mime), size: Number(r.size), storageKey: String(r.storage_key), createdBy: r.created_by === null ? undefined : Number(r.created_by) }
    : undefined;
}

export async function deleteMedia(id: number) {
  await run("DELETE FROM media WHERE id = ?", [id]);
}
