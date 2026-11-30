"use client";

import { useState } from "react";
import { ExternalLink, Play } from "lucide-react";
import { videoSource } from "@/lib/video";
import { cn } from "@/lib/utils";

/**
 * Plays an uploaded clip (with seeking) or a YouTube/Vimeo video inside the page. Nothing loads until it is
 * needed: files load their first frame only, and embeds appear after a tap (so no third-party player runs
 * before the person asks for it).
 */
export function VideoPlayer({ value, title, poster, className, playLabel = "Play video", openLabel = "Open video" }: { value: string; title: string; poster?: string; className?: string; playLabel?: string; openLabel?: string }) {
  const source = videoSource(value);
  const [started, setStarted] = useState(false);
  if (!source) return null;
  if (source.type === "link") {
    return (
      <a href={source.href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center gap-2 text-sky hover:underline">
        <ExternalLink className="h-4 w-4" aria-hidden="true" /> {openLabel}
      </a>
    );
  }
  if (source.type === "file") {
    return (
      <video data-video-player src={source.src} poster={poster} controls preload="metadata" playsInline controlsList="nodownload" className={cn("aspect-video w-full bg-black", className)} aria-label={title}>
        <track kind="captions" />
      </video>
    );
  }
  if (!started) {
    return (
      <button type="button" onClick={() => setStarted(true)} className={cn("group relative flex aspect-video w-full items-center justify-center overflow-hidden bg-black", className)} aria-label={`${playLabel}: ${title}`} data-video-embed-start>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {poster && <img src={poster} alt="" className="absolute inset-0 h-full w-full object-cover opacity-60" />}
        <span className="relative flex h-16 w-16 items-center justify-center rounded-full bg-gold text-navy transition-transform group-hover:scale-105">
          <Play className="h-7 w-7 translate-x-0.5" aria-hidden="true" />
        </span>
      </button>
    );
  }
  return <iframe data-video-embed src={`${source.src}&autoplay=1`} title={title} className={cn("aspect-video w-full", className)} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen loading="lazy" referrerPolicy="strict-origin-when-cross-origin" />;
}
