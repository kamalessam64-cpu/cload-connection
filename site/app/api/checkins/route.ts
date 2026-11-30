import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { checkCheckin, isEmpty, PHOTO_MAX_BYTES, POSES, weekOf, type CheckinPhoto } from "@/lib/checkins";
import { saveCheckin } from "@/lib/checkins-repo";
import { checkinMail, sendCoachingMail } from "@/lib/coaching-email";
import { coachOf } from "@/lib/coaching-repo";
import { todayIn } from "@/lib/dates";
import { storePrivatePhoto } from "@/lib/photos";
import { deleteMedia, getMedia, getUserById } from "@/lib/repo";
import { files } from "@/lib/storage";
import { readForm } from "@/lib/read-body";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const fail = (errors: string[], status = 400) => Response.json({ ok: false, errors }, { status });

/** A coached client sends this week's check-in, with up to three progress photos (front, side, back). */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return fail(["signin"], 401);
  if (!(await coachOf(user.id))) return fail(["coach"], 403);
  const form = await readForm(req, POSES.length * PHOTO_MAX_BYTES + 256 * 1024);
  if (!form) return fail(["photo"], 413);
  const checked = checkCheckin((k) => form.get(k));
  const files = POSES.flatMap((pose) => {
    const f = form.get(`photo_${pose}`);
    return f instanceof File && f.size > 0 ? [{ pose, file: f }] : [];
  });
  const errors = checked.ok ? [] : [...checked.errors];
  if (files.some((f) => f.file.size > PHOTO_MAX_BYTES)) errors.push("photo");
  if (errors.length || !checked.ok) return fail(errors);
  if (isEmpty(checked.data, files.length)) return fail(["empty"]);

  const photos: CheckinPhoto[] = [];
  const week = weekOf(todayIn());
  for (const { pose, file } of files) {
    const stored = await storePrivatePhoto(new Uint8Array(await file.arrayBuffer()), user.id, `checkin-${week}-${pose}`);
    if (!stored) {
      // undo the photos already stored for this request
      for (const p of photos) await removeMedia(p.mediaId);
      return fail(["photo"]);
    }
    photos.push({ mediaId: stored.mediaId, pose });
  }
  const { checkin, replaced, created } = await saveCheckin(user.id, week, checked.data, photos);
  for (const id of replaced) await removeMedia(id);
  // one alert per week: later edits of the same check-in do not email the coach again
  if (created) {
    const coach = await coachOf(user.id);
    const to = coach ? await getUserById(coach.coachId) : undefined;
    if (to) await sendCoachingMail(checkinMail(to.email, user.name, user.id));
  }
  revalidatePath("/[locale]/train/checkin", "page");
  return Response.json({ ok: true, id: checkin.id });
}

async function removeMedia(id: number) {
  const m = await getMedia(id);
  if (!m) return;
  await files().remove(m.storageKey).catch(() => {});
  await deleteMedia(id);
}
