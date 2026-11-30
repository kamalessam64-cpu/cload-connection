"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Play, RotateCcw, SkipForward, X } from "lucide-react";
import { saveWatchAction } from "@/app/[locale]/learn/actions";
import { clock } from "@/lib/video";
import { cn } from "@/lib/utils";

const SPEEDS = [0.75, 1, 1.25, 1.5, 2] as const;
const SAVE_EVERY_SEC = 10;
const NEXT_COUNTDOWN = 6;

export type LessonPlayerLabels = {
  resumeFrom: string;
  startOver: string;
  speed: string;
  completed: string;
  upNext: string;
  playNow: string;
  cancel: string;
  autoComplete: string;
  play: string;
  pause: string;
  mute: string;
  unmute: string;
  fullscreen: string;
  seek: string;
};

/**
 * The lesson video: picks up where the person stopped, remembers the place as they watch, completes the
 * lesson once 90% has played, and offers the next lesson when it ends.
 */
export function LessonPlayer({
  lessonId,
  src,
  title,
  locale,
  slug,
  signedIn,
  startAt,
  initialDone,
  next,
  labels,
}: {
  lessonId: number;
  src: string;
  title: string;
  locale: string;
  slug: string;
  signedIn: boolean;
  startAt: number;
  initialDone: boolean;
  next?: { href: string; title: string };
  labels: LessonPlayerLabels;
}) {
  const router = useRouter();
  const video = useRef<HTMLVideoElement>(null);
  const lastSaved = useRef(startAt);
  const [askResume, setAskResume] = useState(signedIn && startAt > 5);
  const [speed, setSpeed] = useState(1);
  const [done, setDone] = useState(initialDone);
  const [countdown, setCountdown] = useState<number | null>(null);

  const save = useCallback(
    async (force = false) => {
      const v = video.current;
      if (!signedIn || !v || !Number.isFinite(v.currentTime)) return;
      if (!force && Math.abs(v.currentTime - lastSaved.current) < SAVE_EVERY_SEC) return;
      lastSaved.current = v.currentTime;
      const res = await saveWatchAction(lessonId, v.currentTime, v.duration, locale, slug);
      if (res.done && !done) {
        setDone(true);
        router.refresh();
      }
    },
    [signedIn, lessonId, locale, slug, done, router],
  );

  useEffect(() => {
    if (video.current) video.current.playbackRate = speed;
  }, [speed]);

  // keep the place when the tab is hidden or closed
  useEffect(() => {
    const away = () => document.visibilityState === "hidden" && void save(true);
    document.addEventListener("visibilitychange", away);
    return () => document.removeEventListener("visibilitychange", away);
  }, [save]);

  useEffect(() => {
    if (countdown === null || !next) return;
    if (countdown <= 0) {
      router.push(next.href);
      return;
    }
    const t = setTimeout(() => setCountdown((c) => (c === null ? null : c - 1)), 1000);
    return () => clearTimeout(t);
  }, [countdown, next, router]);

  function pickSpeed(s: number) {
    setSpeed(s);
    try {
      localStorage.setItem("peak-speed", String(s));
    } catch {}
  }

  function resume(from: number) {
    const v = video.current;
    setAskResume(false);
    if (!v) return;
    v.currentTime = from;
    void v.play().catch(() => {});
  }

  return (
    <div data-lesson-player>
      <div className="relative bg-black">
        <video
          ref={video}
          data-video
          src={src}
          controls
          preload="metadata"
          playsInline
          controlsList="nodownload"
          className="aspect-video w-full"
          aria-label={title}
          onLoadedMetadata={(e) => {
            // the chosen speed carries over from lesson to lesson on this device
            let saved = speed;
            try {
              const stored = Number(localStorage.getItem("peak-speed"));
              if (SPEEDS.includes(stored as (typeof SPEEDS)[number])) saved = stored;
            } catch {}
            setSpeed(saved);
            e.currentTarget.playbackRate = saved;
            // a video watched to the end starts again from the top
            if (startAt > 5 && startAt >= e.currentTarget.duration * 0.95) setAskResume(false);
          }}
          onPlay={() => {
            setAskResume(false);
            setCountdown(null);
          }}
          onTimeUpdate={() => void save()}
          onPause={() => void save(true)}
          onSeeked={() => void save(true)}
          onEnded={() => {
            void save(true);
            if (next) setCountdown(NEXT_COUNTDOWN);
          }}
        >
          <track kind="captions" />
        </video>

        {askResume && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/70" data-resume>
            <button type="button" onClick={() => resume(startAt)} className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-gold px-6 font-semibold text-navy hover:bg-gold-bright" data-resume-play>
              <Play className="h-5 w-5" aria-hidden="true" />
              {labels.resumeFrom.replace("{time}", clock(startAt))}
            </button>
            <button type="button" onClick={() => resume(0)} className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/40 px-5 text-[14px] text-white hover:border-white" data-start-over>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              {labels.startOver}
            </button>
          </div>
        )}

        {countdown !== null && next && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-black/80 p-6 text-center" data-up-next role="status">
            <p className="text-[14px] uppercase tracking-wide text-ash">{labels.upNext.replace("{n}", String(countdown))}</p>
            <p className="max-w-[520px] text-[22px] font-semibold text-white">{next.title}</p>
            <div className="flex flex-wrap justify-center gap-3">
              <button type="button" onClick={() => router.push(next.href)} className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-gold px-5 font-semibold text-navy hover:bg-gold-bright" data-play-next>
                <SkipForward className="h-4 w-4" aria-hidden="true" />
                {labels.playNow}
              </button>
              <button type="button" onClick={() => setCountdown(null)} className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/40 px-5 text-white hover:border-white" data-cancel-next>
                <X className="h-4 w-4" aria-hidden="true" />
                {labels.cancel}
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 bg-navy-deep px-4 py-2 text-[13px]">
        <span className="text-ash" id={`speed-${lessonId}`}>{labels.speed}</span>
        <div role="group" aria-labelledby={`speed-${lessonId}`} className="flex flex-wrap gap-1">
          {SPEEDS.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={speed === s}
              onClick={() => pickSpeed(s)}
              className={cn("min-h-[32px] min-w-[44px] rounded-full px-2 font-semibold", speed === s ? "bg-gold text-navy" : "text-white/80 hover:text-white")}
              data-speed={s}
            >
              {s}x
            </button>
          ))}
        </div>
        <span className="ms-auto inline-flex items-center gap-1.5 text-ash" data-watch-state={done ? "done" : "open"}>
          {done ? (
            <>
              <Check className="h-4 w-4 text-gold" aria-hidden="true" /> {labels.completed}
            </>
          ) : signedIn ? (
            labels.autoComplete
          ) : null}
        </span>
      </div>
    </div>
  );
}
