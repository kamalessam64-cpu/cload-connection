"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export type AccordionItem = { id: string; title: React.ReactNode; meta?: React.ReactNode; content: React.ReactNode };

/** Animated accordion. Several items may be open at once. */
export function Accordion({ items, defaultOpen = [], itemAttr, className }: { items: AccordionItem[]; defaultOpen?: string[]; itemAttr?: string; className?: string }) {
  const [open, setOpen] = useState<string[]>(defaultOpen);
  const reduce = useReducedMotion();
  const toggle = (id: string) => setOpen((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));

  return (
    <div className={cn("divide-y divide-white/10 border-y border-white/10", className)}>
      {items.map((it) => {
        const isOpen = open.includes(it.id);
        return (
          <div key={it.id} {...(itemAttr ? { [itemAttr]: it.id } : {})}>
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => toggle(it.id)}
              className="group flex w-full items-center gap-4 py-5 text-start"
            >
              <span className="flex-1 text-[19px] leading-snug text-white transition-colors group-hover:text-gold">{it.title}</span>
              {it.meta ? <span className="text-[13px] text-ash">{it.meta}</span> : null}
              <ChevronDown className={cn("h-5 w-5 shrink-0 text-gold transition-transform duration-300", isOpen && "rotate-180")} aria-hidden="true" />
            </button>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  key="body"
                  initial={reduce ? false : { height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={reduce ? undefined : { height: 0, opacity: 0 }}
                  transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
                  className="overflow-hidden"
                >
                  <div className="pb-6">{it.content}</div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
