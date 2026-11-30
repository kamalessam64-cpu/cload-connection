"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Maximize, Pause, Play, RotateCcw, SkipForward, Volume2, VolumeX, X } from "lucide-react";
import { lessonVideoAction, saveWatchAction } from "@/app/[locale]/learn/actions";
import { clock } from "@/lib/video";
import { cn } from "@/lib/utils";
import type { LessonPlayerLabels } from "./LessonPlayer";

const ORIGIN = "https://www.youtube-nocookie.com";
const SPEEDS = [0.75, 1, 1.25, 1.5, 2] as const;
const SAVE_EVERY_SEC = 10;
const NEXT_COUNTDOWN = 6;
/** YouTube shows its title, logo and "More videos" for about 3 seconds whenever playback starts; the cover waits it out */
const WARMUP_MS = 4000;

type Info = { currentTime?: number; playerState?: number; duration?: number };

/**
 * Plays one part of a YouTube video as a lesson, with Peak's own controls. The timeline runs from 0 to the
 * part's length and playback stops at the part's end. YouTube's own controls are turned off and a layer over
 * the frame takes every click, so learners stay inside the lesson. Like uploaded videos, it remembers where
 * the person stopped and completes the lesson at 90%. The page holds no video id: it is asked for on the first
 * press of play, and only someone allowed to open the lesson gets it.
 */
export function YouTubeClipPlayer({
  lessonId,
  poster,
  start,
  end,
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
  poster?: string;
  start: number;
  end?: number;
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
  const frame = useRef<HTMLIFrameElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [length, setLength] = useState(end ? end - start : 0);
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(false);
  // true only once YouTube reports the picture is actually moving; until then Peak's cover stays on
  const [live, setLive] = useState(false);
  const [started, setStarted] = useState(false);
  const [ended, setEnded] = useState(false);
  const [muted, setMuted] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [done, setDone] = useState(initialDone);
  const [askResume, setAskResume] = useState(signedIn && startAt > 5);
  const [countdown, setCountdown] = useState<number | null>(null);
  const lastSaved = useRef(startAt);
  const atRef = useRef(0);
  // the player reports the end more than once; act on it once
  const endedRef = useRef(false);
  // the sound starts at once; the picture shows when YouTube's start-up overlay has gone
  const warmRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const liveRef = useRef(false);
  const asking = useRef(false);
  const startWhenReady = useRef(false);

  const send = useCallback((func: string, args: unknown[] = []) => {
    frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "command", func, args, id: lessonId, channel: "widget" }), ORIGIN);
  }, [lessonId]);

  const save = useCallback(
    async (force = false) => {
      if (!signedIn || length <= 0) return;
      const pos = atRef.current;
      if (!force && Math.abs(pos - lastSaved.current) < SAVE_EVERY_SEC) return;
      lastSaved.current = pos;
      const res = await saveWatchAction(lessonId, pos, length, locale, slug);
      if (res.done && !done) {
        setDone(true);
        router.refresh();
      }
    },
    [signedIn, length, lessonId, locale, slug, done, router],
  );

  // keep Peak's cover on while YouTube's own overlay shows, then reveal the picture
  const coverThenShow = useCallback(() => {
    if (warmRef.current) clearTimeout(warmRef.current);
    liveRef.current = false;
    setLive(false);
    warmRef.current = setTimeout(() => {
      warmRef.current = null;
      liveRef.current = true;
      setLive(true);
    }, WARMUP_MS);
  }, []);

  const finish = useCallback(() => {
    if (endedRef.current) return;
    endedRef.current = true;
    send("pauseVideo");
    setPlaying(false);
    liveRef.current = false;
    setLive(false);
    setEnded(true);
    atRef.current = length;
    setAt(length);
    void save(true);
    if (next) setCountdown(NEXT_COUNTDOWN);
  }, [send, length, save, next]);

  // listen to the player: where it is, whether it plays, and how long the video is
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== ORIGIN || e.source !== frame.current?.contentWindow) return;
      let data: { event?: string; info?: Info | number };
      try {
        data = JSON.parse(String(e.data));
      } catch {
        return;
      }
      if (data.event === "onReady") setReady(true);
      const info = typeof data.info === "object" && data.info ? data.info : data.event === "onStateChange" ? { playerState: data.info as number } : null;
      if (!info) return;
      if (!end && info.duration && info.duration > start) setLength(info.duration - start);
      if (typeof info.currentTime === "number") {
        const rel = Math.max(0, info.currentTime - start);
        atRef.current = rel;
        setAt(rel);
        if (end && info.currentTime >= end - 0.25) finish();
        else void save();
      }
      if (info.playerState === 1) {
        setPlaying(true);
        if (!liveRef.current && !warmRef.current) coverThenShow();
      }
      if (info.playerState === 2 && liveRef.current) {
        setPlaying(false);
        liveRef.current = false;
        setLive(false);
        void save(true);
      }
      if (info.playerState === 0) finish();
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [start, end, finish, save, coverThenShow]);

  useEffect(() => () => {
    if (warmRef.current) clearTimeout(warmRef.current);
  }, []);

  // ask the player to start talking to this page until it answers
  useEffect(() => {
    if (ready || !src) return;
    const t = setInterval(() => frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "listening", id: lessonId, channel: "widget" }), ORIGIN), 400);
    return () => clearInterval(t);
  }, [ready, src, lessonId]);

  // the player has just loaded after the first press of play
  useEffect(() => {
    if (!ready || !startWhenReady.current) return;
    startWhenReady.current = false;
    send("setPlaybackRate", [speed]);
    if (muted) send("mute");
    send("playVideo");
  }, [ready, send, speed, muted]);

  useEffect(() => {
    if (countdown === null || !next) return;
    if (countdown <= 0) {
      router.push(next.href);
      return;
    }
    const t = setTimeout(() => setCountdown((c) => (c === null ? null : c - 1)), 1000);
    return () => clearTimeout(t);
  }, [countdown, next, router]);

  useEffect(() => {
    const away = () => document.visibilityState === "hidden" && void save(true);
    document.addEventListener("visibilitychange", away);
    return () => document.removeEventListener("visibilitychange", away);
  }, [save]);

  function seek(rel: number) {
    const to = Math.min(Math.max(0, rel), Math.max(0, length - 0.5));
    atRef.current = to;
    setAt(to);
    setEnded(false);
    endedRef.current = false;
    // a jump while playing brings YouTube's overlay back, so the cover returns for a moment
    if (liveRef.current || warmRef.current) coverThenShow();
    send("seekTo", [start + to, true]);
  }

  async function play(from?: number) {
    setAskResume(false);
    setCountdown(null);
    if (!started) {
      // the speed chosen on an earlier lesson carries over on this device
      try {
        const stored = Number(localStorage.getItem("peak-speed"));
        if (SPEEDS.includes(stored as (typeof SPEEDS)[number])) {
          setSpeed(stored);
          send("setPlaybackRate", [stored]);
        }
      } catch {}
    }
    setStarted(true);
    setPlaying(true);
    if (!src) {
      if (asking.current) return;
      asking.current = true;
      const video = await lessonVideoAction(lessonId).catch(() => null);
      asking.current = false;
      if (!video) {
        setPlaying(false);
        return;
      }
      const offset = Math.floor(from ?? atRef.current);
      atRef.current = offset;
      setAt(offset);
      startWhenReady.current = true;
      setSrc(`${ORIGIN}/embed/${video.videoId}?enablejsapi=1&autoplay=1&controls=0&disablekb=1&fs=0&rel=0&iv_load_policy=3&playsinline=1&cc_load_policy=0&start=${start + offset}${end ? `&end=${end}` : ""}`);
      // if the browser will not start the video by itself, the play button comes back to try again
      setTimeout(() => {
        if (!liveRef.current && !warmRef.current) setPlaying(false);
      }, 12_000);
      return;
    }
    if (from !== undefined) seek(from);
    else if (ended) seek(0);
    send("playVideo");
  }

  function pause() {
    startWhenReady.current = false;
    if (warmRef.current) {
      clearTimeout(warmRef.current);
      warmRef.current = null;
    }
    send("pauseVideo");
    setPlaying(false);
    liveRef.current = false;
    setLive(false);
    void save(true);
  }

  function pickSpeed(s: number) {
    setSpeed(s);
    send("setPlaybackRate", [s]);
    try {
      localStorage.setItem("peak-speed", String(s));
    } catch {}
  }

  function toggleMute() {
    send(muted ? "unMute" : "mute");
    setMuted(!muted);
  }

  function fullscreen() {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void box.current?.requestFullscreen?.().catch(() => {});
  }

  const covered = !live;
  const loading = started && playing && !live;

  return (
    <div data-lesson-player data-youtube-clip>
      <div
        ref={box}
        tabIndex={0}
        className="group relative aspect-video w-full overflow-hidden bg-black outline-none focus-visible:ring-2 focus-visible:ring-gold"
        aria-label={title}
        onKeyDown={(e) => {
          if (e.key === " " || e.key === "k") {
            e.preventDefault();
            if (playing) pause();
            else play();
          } else if (e.key === "ArrowRight") seek(at + 5);
          else if (e.key === "ArrowLeft") seek(at - 5);
        }}
      >
        {src && (
          <iframe
            ref={frame}
            data-embed
            src={src}
            title={title}
            className="pointer-events-none absolute inset-0 h-full w-full"
            allow="autoplay; encrypted-media; picture-in-picture"
            referrerPolicy="strict-origin-when-cross-origin"
            tabIndex={-1}
          />
        )}
        {/* takes every click, so YouTube's own buttons, title and suggestions never come up */}
        <button type="button" className="absolute inset-0 h-full w-full cursor-pointer" aria-label={playing ? labels.pause : labels.play} onClick={() => (playing ? pause() : play())} tabIndex={-1} />

        {covered && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-navy" data-clip-cover>
            {poster && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={poster} alt="" className="absolute inset-0 h-full w-full object-cover opacity-40" />
            )}
            {countdown !== null && next ? (
              <div className="relative flex flex-col items-center gap-4 p-6 text-center" data-up-next role="status">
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
            ) : askResume && !started ? (
              <div className="relative flex flex-col items-center gap-3" data-resume>
                <button type="button" onClick={() => play(startAt)} className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-gold px-6 font-semibold text-navy hover:bg-gold-bright" data-resume-play>
                  <Play className="h-5 w-5" aria-hidden="true" />
                  {labels.resumeFrom.replace("{time}", clock(startAt))}
                </button>
                <button type="button" onClick={() => play(0)} className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/40 px-5 text-[14px] text-white hover:border-white" data-start-over>
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  {labels.startOver}
                </button>
              </div>
            ) : loading ? (
              <span className="relative h-14 w-14 animate-spin rounded-full border-4 border-white/20 border-t-gold" role="status" aria-label={labels.play} data-clip-loading />
            ) : (
              <button type="button" onClick={() => play()} className="relative flex h-20 w-20 items-center justify-center rounded-full bg-gold text-navy transition-transform hover:scale-105" aria-label={ended ? labels.startOver : labels.play} data-clip-play>
                {ended ? <RotateCcw className="h-8 w-8" aria-hidden="true" /> : <Play className="h-9 w-9 translate-x-0.5" aria-hidden="true" />}
              </button>
            )}
          </div>
        )}
      </div>

      <div className="grid gap-2 bg-navy-deep px-4 py-3 text-[13px]">
        {/* video timelines run left to right in every language */}
        <div className="flex items-center gap-3" dir="ltr">
          <button type="button" onClick={() => (playing ? pause() : play())} className="grid h-9 w-9 place-items-center text-white hover:text-gold" aria-label={playing ? labels.pause : labels.play} data-clip-toggle>
            {playing ? <Pause className="h-5 w-5" aria-hidden="true" /> : <Play className="h-5 w-5" aria-hidden="true" />}
          </button>
          <input
            type="range"
            min={0}
            max={Math.max(1, Math.round(length))}
            step={1}
            value={Math.round(Math.min(at, length))}
            onChange={(e) => seek(Number(e.target.value))}
            className="h-1 flex-1 cursor-pointer accent-[var(--color-gold,#F2B92C)]"
            aria-label={labels.seek}
            aria-valuetext={`${clock(at)} / ${clock(length)}`}
            data-clip-seek
          />
          <span className="w-[88px] shrink-0 text-end tabular-nums text-white/80" dir="ltr" data-clip-time>
            {clock(at)} / {clock(length)}
          </span>
          <button type="button" onClick={toggleMute} className="grid h-9 w-9 place-items-center text-white hover:text-gold" aria-label={muted ? labels.unmute : labels.mute}>
            {muted ? <VolumeX className="h-5 w-5" aria-hidden="true" /> : <Volume2 className="h-5 w-5" aria-hidden="true" />}
          </button>
          <button type="button" onClick={fullscreen} className="grid h-9 w-9 place-items-center text-white hover:text-gold" aria-label={labels.fullscreen}>
            <Maximize className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="text-ash" id={`speed-${lessonId}`}>{labels.speed}</span>
          <div role="group" aria-labelledby={`speed-${lessonId}`} className="flex flex-wrap gap-1">
            {SPEEDS.map((s) => (
              <button key={s} type="button" aria-pressed={speed === s} onClick={() => pickSpeed(s)} className={cn("min-h-[32px] min-w-[44px] rounded-full px-2 font-semibold", speed === s ? "bg-gold text-navy" : "text-white/80 hover:text-white")} data-speed={s}>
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
    </div>
  );
}
