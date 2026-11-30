"use client";

import { useEffect, useRef, useState } from "react";
import { PlayCircle, X } from "lucide-react";
import { VideoPlayer } from "@/components/VideoPlayer";

/**
 * "Watch the video" on a page hero. Nothing plays until it is tapped; the player opens over the page
 * and closes with the button, the Escape key or a tap outside it.
 */
export function IntroVideo({ value, poster, title, watchLabel, closeLabel }: { value: string; poster?: string; title: string; watchLabel: string; closeLabel: string }) {
  const [open, setOpen] = useState(false);
  const closeBtn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    closeBtn.current?.focus();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open]);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="inline-flex min-h-[44px] items-center gap-2 font-semibold text-white underline-offset-4 hover:underline" data-intro-video>
        <PlayCircle className="h-6 w-6 text-gold" aria-hidden="true" /> {watchLabel}
      </button>
      {open && (
        <div role="dialog" aria-modal="true" aria-label={title} className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4" onClick={(e) => e.target === e.currentTarget && setOpen(false)} data-intro-dialog>
          <div className="w-full max-w-[960px]">
            <div className="mb-2 flex justify-end">
              <button ref={closeBtn} type="button" onClick={() => setOpen(false)} aria-label={closeLabel} className="p-2 text-white hover:text-gold">
                <X className="h-6 w-6" />
              </button>
            </div>
            <VideoPlayer value={value} title={title} poster={poster} />
          </div>
        </div>
      )}
    </>
  );
}
