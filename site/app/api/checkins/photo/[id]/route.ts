import { Readable } from "node:stream";
import { getCurrentUser } from "@/lib/auth";
import { photoOwner, removeCheckinPhoto } from "@/lib/checkins-repo";
import { canCoach } from "@/lib/coaching-repo";
import { deleteMedia, getMedia } from "@/lib/repo";
import { files } from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const deny = () => new Response("Not found", { status: 404 });

/** A progress photo, only for the client who took it, their coach, and Peak admins. Never cached by shared caches. */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const id = Number((await ctx.params).id);
  const user = await getCurrentUser();
  if (!user || !Number.isInteger(id)) return deny();
  const media = await getMedia(id);
  const owner = media?.kind === "checkin" ? await photoOwner(id) : undefined;
  if (!media || owner === undefined) return deny();
  if (owner !== user.id && !(await canCoach(user, owner))) return deny();
  let opened;
  try {
    opened = await files().open(media.storageKey);
  } catch {
    return deny();
  }
  return new Response(Readable.toWeb(opened.stream) as ReadableStream, {
    headers: {
      "Content-Type": media.mime,
      "Content-Length": String(opened.size),
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
      "Content-Disposition": "inline",
    },
  });
}

/** The client deletes one of their own photos. The file is removed from storage, not only hidden. */
export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const id = Number((await ctx.params).id);
  const user = await getCurrentUser();
  if (!user || !Number.isInteger(id)) return deny();
  const media = await getMedia(id);
  if ((media?.kind !== "checkin" && media?.kind !== "checkin-video") || !(await removeCheckinPhoto(user.id, id))) return deny();
  await files().remove(media.storageKey).catch(() => {});
  await deleteMedia(id);
  return Response.json({ ok: true });
}
