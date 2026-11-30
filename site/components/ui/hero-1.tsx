"use client";

import * as React from "react";
import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import { Search, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export type Hero1Props = {
  badge?: string;
  title?: string;
  subtitle?: string;
  placeholder?: string;
  suggestions?: string[];
  activeSuggestion?: string | null;
  onSearch?: (value: string) => void;
  /** Label of the gold search button (the page's main action); with it, the search bar is a form. */
  searchLabel?: string;
  onSubmit?: () => void;
  onSuggestion?: (value: string) => void;
  showHeader?: boolean;
  fullScreen?: boolean;
  className?: string;
  /** Optional background photo with a full description; a navy wash keeps the text readable. */
  photo?: { src: string; alt: string; credit?: string };
};

const Beams = () => (
  <>
    <div className="pointer-events-none absolute right-[-30rem] top-[-40rem] z-[0] flex rotate-[-20deg] skew-[-40deg] gap-[10rem] opacity-50 blur-[4rem]">
      {[0, 1, 2].map((i) => (
        <div key={i} className="beam-drift h-[20rem] w-[10rem] bg-linear-90 from-white to-blue-300" style={{ animationDelay: `${i * -3}s` }} />
      ))}
    </div>
    <div className="pointer-events-none absolute right-[-50rem] top-[-50rem] z-[0] flex rotate-[-20deg] skew-[-40deg] gap-[10rem] opacity-50 blur-[4rem]">
      {[0, 1, 2].map((i) => (
        <div key={i} className="beam-drift h-[20rem] w-[10rem] bg-linear-90 from-white to-blue-300" style={{ animationDelay: `${i * -3}s` }} />
      ))}
    </div>
    <div className="pointer-events-none absolute right-[-60rem] top-[-60rem] z-[0] flex rotate-[-20deg] skew-[-40deg] gap-[10rem] opacity-50 blur-[4rem]">
      {[0, 1, 2].map((i) => (
        <div key={i} className="beam-drift h-[30rem] w-[10rem] bg-linear-90 from-white to-blue-300" style={{ animationDelay: `${i * -4}s`, animationDuration: "18s" }} />
      ))}
    </div>
  </>
);

const Hero1 = ({
  badge = "Peak Performers",
  title = "Performance is not random. It is engineered.",
  subtitle = "Courses, coaching and programs built on sport science.",
  placeholder = "What do you want to learn today?",
  suggestions = [],
  activeSuggestion = null,
  onSearch,
  searchLabel,
  onSubmit,
  onSuggestion,
  showHeader = true,
  fullScreen = true,
  className,
  photo,
}: Hero1Props) => {
  const [query, setQuery] = React.useState("");
  const reduce = useReducedMotion();
  const rise = (i: number) =>
    reduce ? {} : { initial: { opacity: 0, y: 18 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.6, delay: 0.08 * i, ease: [0.22, 1, 0.36, 1] as const } };

  return (
    <div className={cn("relative flex flex-col overflow-hidden bg-navy text-white", fullScreen ? "min-h-screen" : "min-h-[560px]", className)}>
      {photo && (
        <>
          <Image src={photo.src} alt={photo.alt} fill priority sizes="100vw" className="ken-burns object-cover" unoptimized={photo.src.startsWith("/api/")} />
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-navy/85 via-navy/75 to-navy" />
          {photo.credit && <p className="absolute bottom-3 end-4 z-10 text-[12px] text-white/80">{photo.credit}</p>}
        </>
      )}
      <Beams />

      {showHeader && (
        <header className="relative z-10 flex items-center justify-between p-6">
          <div className="text-md font-bold">Peak Performers</div>
          <button className="cursor-pointer rounded-full bg-white px-4 py-2 text-sm font-semibold text-black hover:bg-gray-200">
            Get Started
          </button>
        </header>
      )}

      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-4 py-16 text-center">
        <div className="mx-auto w-full max-w-4xl space-y-6">
          <motion.div className="flex justify-center" {...rise(0)}>
            <div className="mx-4 flex w-fit items-center gap-2 rounded-full bg-navy-deep px-4 py-2">
              <span className="flex items-center gap-2 text-xs">
                <span className="rounded-full bg-black p-1">
                  <Sparkles className="h-3 w-3 text-gold" aria-hidden="true" />
                </span>
                {badge}
              </span>
            </div>
          </motion.div>

          <motion.h1 className="text-4xl font-bold leading-tight tracking-tight md:text-6xl" {...rise(1)}>{title}</motion.h1>
          <motion.p className="mx-auto max-w-2xl text-base text-mist md:text-lg" {...rise(2)}>{subtitle}</motion.p>

          <motion.div className="relative mx-auto w-full max-w-2xl" {...rise(3)}>
            <form
              role="search"
              onSubmit={(e) => {
                e.preventDefault();
                onSubmit?.();
              }}
              className="flex items-center rounded-full bg-navy-deep p-3 ring-1 ring-white/10 transition-shadow duration-300 focus-within:shadow-[0_0_0_6px_rgba(240,184,46,0.12)] focus-within:ring-gold">
              <span className="rounded-full p-2" aria-hidden="true">
                <Search className="h-5 w-5 text-gray-400" />
              </span>
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  onSearch?.(e.target.value);
                }}
                placeholder={placeholder}
                aria-label={placeholder}
                className="min-w-0 flex-1 bg-transparent px-2 text-gray-200 outline-none placeholder:text-ash"
                data-course-search
              />
              {searchLabel && (
                <button type="submit" className="btn-solid !min-h-[44px] shrink-0 !rounded-full !px-5 !text-[15px]" data-search-submit>
                  {searchLabel}
                </button>
              )}
            </form>
          </motion.div>

          {suggestions.length > 0 && (
            <motion.div className="mx-auto mt-10 flex max-w-2xl flex-wrap justify-center gap-2" {...rise(4)}>
              {suggestions.map((s) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={activeSuggestion === s}
                  onClick={() => onSuggestion?.(s)}
                  className={cn(
                    "rounded-full px-4 py-2 text-sm transition-all duration-200 active:scale-95",
                    activeSuggestion === s ? "bg-gold text-navy" : "bg-navy-deep hover:bg-[#10265e]",
                  )}
                >
                  {s}
                </button>
              ))}
            </motion.div>
          )}
        </div>
      </main>
    </div>
  );
};

export { Hero1 };

export default Hero1;
