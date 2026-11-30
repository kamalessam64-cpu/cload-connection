import { getCurrentUser } from "@/lib/auth";
import { removeMediaFile } from "@/lib/account-data";
import { setCustomExerciseMedia, setExerciseMedia, exercisesById } from "@/lib/coaching-repo";
import { libraryExercise } from "@/lib/exercises";
import { VIDEO_MAX_MB } from "@/lib/video";
import { storeVideoUpload } from "@/lib/video-upload";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * A coach uploads their own demo clip for an exercise (?exercise=ID). It plays in the library and in their
 * clients' workout screens, and only that coach, their clients and admins can watch it.
 */
export async function PUT(req: Request) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "coach" && user.role !== "admin")) return Response.json({ error: "Not allowed" }, { status: 403 });
  const exerciseId = new URL(req.url).searchParams.get("exercise") ?? "";
  const custom = /^c\d+$/.test(exerciseId) ? (await exercisesById([exerciseId])).get(exerciseId) : undefined;
  if (!libraryExercise(exerciseId) && !(custom && (custom.coachId === user.id || user.role === "admin"))) return Response.json({ error: "Unknown exercise" }, { status: 404 });

  const up = await storeVideoUpload(req, "demo", VIDEO_MAX_MB.demo, user.id);
  if (!up.ok) return Response.json({ error: up.error }, { status: up.status });
  const value = `/api/media/${up.mediaId}`;
  const previous = custom ? custom.media : (await exercisesById([exerciseId], user.id)).get(exerciseId)?.media;
  if (custom) await setCustomExerciseMedia(exerciseId, value);
  else await setExerciseMedia(user.id, exerciseId, value);
  // the clip it replaces is deleted, not left behind in storage
  const old = /^\/api\/media\/(\d+)$/.exec(previous ?? "")?.[1];
  if (old) await removeMediaFile(Number(old));
  return Response.json({ ok: true, media: value });
}
