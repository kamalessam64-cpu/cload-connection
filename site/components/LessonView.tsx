import { Download } from "lucide-react";
import type { Lesson } from "@/lib/repo";
import { renderMarkdown } from "@/lib/markdown";
import { parseVideoUrl, youtubeClip } from "@/lib/video";
import { LessonPlayer, type LessonPlayerLabels } from "./LessonPlayer";
import { YouTubeClipPlayer } from "./YouTubeClipPlayer";

export type PlayerContext = {
  locale: string;
  slug: string;
  signedIn: boolean;
  startAt: number;
  initialDone: boolean;
  next?: { href: string; title: string };
  labels: LessonPlayerLabels;
};

/** The video at the top of a lesson. Uploaded and direct files get the full player, YouTube gets Peak's player for its part only, Vimeo plays embedded. */
export function LessonMedia({ lesson, lang, player, embedFallback, poster }: { lesson: Lesson; lang: "ar" | "en"; player: PlayerContext; embedFallback: string; poster?: string }) {
  if (lesson.type !== "video") return null;
  const embed = lesson.videoUrl ? parseVideoUrl(lesson.videoUrl) : null;
  const fileSrc = lesson.mediaId ? `/api/media/${lesson.mediaId}` : embed?.provider === "direct" ? embed.embedUrl : null;
  if (fileSrc) return <LessonPlayer lessonId={lesson.id} src={fileSrc} title={lesson.title[lang]} {...player} />;
  const clip = youtubeClip(lesson.videoUrl);
  if (clip) return <YouTubeClipPlayer lessonId={lesson.id} poster={poster} start={clip.start} end={clip.end} title={lesson.title[lang]} {...player} />;
  if (embed) {
    return (
      <iframe
        data-embed
        src={embed.embedUrl}
        title={lesson.title[lang]}
        className="aspect-video w-full bg-black"
        allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
      />
    );
  }
  return lesson.videoUrl ? (
    <a href={lesson.videoUrl} target="_blank" rel="noopener noreferrer" className="block bg-navy-deep p-8 text-sky underline">
      {embedFallback}
    </a>
  ) : null;
}

/** True when the lesson's video reports its own progress (so it completes itself at 90%): uploads, direct files and YouTube. */
export function selfTracking(lesson: Lesson): boolean {
  if (lesson.type !== "video") return false;
  const provider = parseVideoUrl(lesson.videoUrl ?? "")?.provider;
  return Boolean(lesson.mediaId) || provider === "direct" || provider === "youtube";
}

/** The written part of a lesson: the file to download and the notes or article. */
export function LessonBody({ lesson, lang, labels }: { lesson: Lesson; lang: "ar" | "en"; labels: { download: string } }) {
  const body = lesson.body[lang] || lesson.body[lang === "ar" ? "en" : "ar"];
  return (
    <div className="grid gap-8">
      {lesson.type === "file" && lesson.mediaId && (
        <a
          data-file
          href={`/api/media/${lesson.mediaId}`}
          className="flex w-fit items-center gap-3 rounded-[20px] border-[1.5px] border-gold/70 bg-navy-deep px-6 py-5 text-[18px] text-white transition hover:border-gold"
        >
          <Download className="h-5 w-5 text-gold" aria-hidden="true" />
          {labels.download}
        </a>
      )}
      {body ? <div data-article className="prose-peak max-w-[760px]" dangerouslySetInnerHTML={{ __html: renderMarkdown(body) }} /> : null}
    </div>
  );
}
