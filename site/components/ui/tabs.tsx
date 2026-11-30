"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export type Tab = { id: string; label: string; content: React.ReactNode };

/** Tabs with a sliding gold indicator. The active tab follows the URL hash so it can be linked to. */
export function Tabs({ tabs, className }: { tabs: Tab[]; className?: string }) {
  const [active, setActive] = useState(tabs[0]?.id);
  const reduce = useReducedMotion();

  useEffect(() => {
    const fromHash = () => {
      const h = window.location.hash.slice(1);
      if (tabs.some((t) => t.id === h)) setActive(h);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [tabs]);

  const current = tabs.find((t) => t.id === active) ?? tabs[0];

  return (
    <div className={className}>
      <div role="tablist" className="sticky top-0 z-20 -mx-6 flex gap-1 overflow-x-auto border-b border-white/10 bg-navy/90 px-6 backdrop-blur">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            type="button"
            aria-selected={t.id === current.id}
            onClick={() => {
              setActive(t.id);
              history.replaceState(null, "", `#${t.id}`);
            }}
            className={cn("relative whitespace-nowrap px-4 py-4 text-[15px] font-semibold transition-colors", t.id === current.id ? "text-white" : "text-ash hover:text-white")}
          >
            {t.label}
            {t.id === current.id && (
              <motion.span layoutId="tab-indicator" className="absolute inset-x-2 -bottom-px h-[3px] rounded-full bg-gold" transition={{ type: "spring", stiffness: 500, damping: 40 }} />
            )}
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={current.id}
          role="tabpanel"
          data-tabpanel={current.id}
          initial={reduce ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? undefined : { opacity: 0, y: -8 }}
          transition={{ duration: 0.25 }}
          className="pt-10"
        >
          {current.content}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
