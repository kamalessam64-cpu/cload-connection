import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { removeMediaFile } from "@/lib/account-data";
import { weekOf } from "@/lib/checkins";
import { addCheckinVideo } from "@/lib/checkins-repo";
import { coachOf } from "@/lib/coaching-repo";
import { todayIn } from "@/lib/dates";
import { VIDEO_MAX_MB } from "@/lib/video";
import { storeVideoUpload } from "@/lib/video-upload";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** A client adds a form-check video to this week's check-in (two a week at most). Private like the photos. */
export async function PUT(req: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "signin" }, { status: 401 });
  if (!(await coachOf(user.id))) return Response.json({ error: "coach" }, { status: 403 });
  const up = await storeVideoUpload(req, "checkin-video", VIDEO_MAX_MB.checkin, user.id);
  if (!up.ok) return Response.json({ error: up.error }, { status: up.status });
  if (!(await addCheckinVideo(user.id, weekOf(todayIn()), up.mediaId))) {
    await removeMediaFile(up.mediaId);
    return Response.json({ error: "limit" }, { status: 409 });
  }
  revalidatePath("/[locale]/train/checkin", "page");
  return Response.json({ ok: true, mediaId: up.mediaId });
}
