import { Readable } from "node:stream";
import { canAccessLesson } from "@/lib/access";
import { getCurrentUser } from "@/lib/auth";
import { parseRange } from "@/lib/http-range";
import { getCourseById, getLesson, getMedia, isEnrolled } from "@/lib/repo";
import { db } from "@/lib/db";
import { files } from "@/lib/storage";
import { getArticles, getItems } from "@/lib/content";
import { photoOwner } from "@/lib/checkins-repo";
import { canCoach, coachOf } from "@/lib/coaching-repo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function allowed(mediaId: number, kind: string, createdBy?: number): Promise<boolean> {
  if (kind === "image") return true; // covers are public
  const user = await getCurrentUser();
  if (user?.role === "admin") return true;
  if (kind === "cv" || kind === "checkin") return false;
  // a coach's demo clip: that coach and their clients
  if (kind === "demo") return Boolean(user && createdBy !== undefined && (user.id === createdBy || (await coachOf(user.id))?.coachId === createdBy));
  // a form-check video: the client and their coach
  if (kind === "checkin-video") {
    const owner = await photoOwner(mediaId);
    return Boolean(user && owner !== undefined && (owner === user.id || (await canCoach(user, owner))));
  }
  // intro videos on the home and coaching pages are public
  if (kind === "video" && (await getItems("photos")).some((p) => p.video === `/api/media/${mediaId}`)) return true;
  const rows = (await (await db()).execute({ sql: "SELECT id FROM lessons WHERE media_id = ?", args: [mediaId] })).rows;
  for (const r of rows) {
    const lesson = await getLesson(Number(r.id));
    const course = lesson ? await getCourseById(lesson.courseId) : undefined;
    if (!lesson || !course || !course.id) continue;
    const enrolled = user ? await isEnrolled(user.id, course.id) : false;
    if (canAccessLesson({ user: user ? { id: user.id, role: user.role } : null, course: { id: course.id, free: course.free }, lesson, enrolled })) return true;
  }
  // files attached to knowledge hub items are open to everyone
  const path = `/api/media/${mediaId}`;
  for (const a of await getArticles()) {
    if (a.file === path) return true;
  }
  return false;
}

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const id = Number((await ctx.params).id);
  const media = Number.isInteger(id) ? await getMedia(id) : undefined;
  if (!media) return new Response("Not found", { status: 404 });
  if (!(await allowed(media.id, media.kind, media.createdBy))) return new Response("Forbidden", { status: 403 });

  // on R2, videos and downloads go straight from the bucket through a link that works for a few minutes
  // (the access check above has already passed), so large files never pass through this server
  const store = files();
  if (store.kind === "r2" && media.kind !== "image") {
    const url = await store.signedUrl(media.storageKey, {
      seconds: media.kind === "video" || media.kind === "demo" || media.kind === "checkin-video" ? 4 * 60 * 60 : 300,
      contentType: media.mime,
      download: media.kind === "file" || media.kind === "cv" ? media.originalName : undefined,
    });
    if (url) return new Response(null, { status: 302, headers: { Location: url, "Cache-Control": "private, no-store" } });
  }

  let size: number;
  try {
    size = await store.size(media.storageKey);
  } catch {
    return new Response("Not found", { status: 404 });
  }

  const range = parseRange(req.headers.get("range"), size);
  if (range === "unsatisfiable") return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });

  // CVs are private: only the admin can open them (the checks above never allow "cv" for anyone else)
  const disposition = media.kind === "file" || media.kind === "cv" ? "attachment" : "inline";
  const headers: Record<string, string> = {
    "Content-Type": media.mime,
    "Accept-Ranges": "bytes",
    "Content-Disposition": `${disposition}; filename*=UTF-8''${encodeURIComponent(media.originalName)}`,
    "Cache-Control": media.kind === "image" ? "public, max-age=3600" : "private, no-store",
  };

  if (range) {
    const { stream } = await store.open(media.storageKey, range);
    headers["Content-Range"] = `bytes ${range.start}-${range.end}/${size}`;
    headers["Content-Length"] = String(range.end - range.start + 1);
    return new Response(Readable.toWeb(stream) as ReadableStream, { status: 206, headers });
  }
  const { stream } = await store.open(media.storageKey);
  headers["Content-Length"] = String(size);
  return new Response(Readable.toWeb(stream) as ReadableStream, { status: 200, headers });
}
