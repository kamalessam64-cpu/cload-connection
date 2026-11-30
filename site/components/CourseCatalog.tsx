"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { CourseCard, type CourseCardItem } from "./CourseCard";
import { Hero1 } from "@/components/ui/hero-1";

type Filter = "free" | "offers" | "workshop" | "series";

export function CourseCatalog({
  items,
  copy,
  photo,
}: {
  photo?: { src: string; alt: string; credit?: string };
  items: CourseCardItem[];
  copy: { badge: string; title: string; subtitle: string; placeholder: string; search: string; free: string; offers: string; workshops: string; series: string; noResults: string };
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter | null>(null);
  const reduce = useReducedMotion();

  const labels: Record<Filter, string> = { free: copy.free, offers: copy.offers, workshop: copy.workshops, series: copy.series };
  const active = filter ? labels[filter] : null;

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    // offers first, then everything else in its usual order
    const ordered = [...items.filter((i) => i.price.kind === "discount"), ...items.filter((i) => i.price.kind !== "discount")];
    return ordered.filter((i) => {
      if (filter === "free" && !i.free) return false;
      if (filter === "offers" && i.price.kind !== "discount") return false;
      if ((filter === "workshop" || filter === "series") && i.kind !== filter) return false;
      return !q || (i.searchText ?? "").includes(q);
    });
  }, [items, query, filter]);

  return (
    <>
      <Hero1
        fullScreen={false}
        photo={photo}
        showHeader={false}
        badge={copy.badge}
        title={copy.title}
        subtitle={copy.subtitle}
        placeholder={copy.placeholder}
        suggestions={Object.values(labels)}
        activeSuggestion={active}
        onSearch={setQuery}
        searchLabel={copy.search}
        onSubmit={() => document.getElementById("results")?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" })}
        onSuggestion={(label) => {
          const key = (Object.keys(labels) as Filter[]).find((k) => labels[k] === label)!;
          setFilter((cur) => (cur === key ? null : key));
        }}
      />
      <section id="results" className="mx-auto max-w-[1280px] scroll-mt-24 px-6 py-[60px] md:py-[80px]">
        <motion.div layout={!reduce} className="grid gap-6 md:grid-cols-2 lg:grid-cols-3" aria-live="polite">
          <AnimatePresence mode="popLayout">
            {shown.map((i, n) => (
              <motion.div
                key={i.slug}
                layout={!reduce}
                initial={reduce ? false : { opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? undefined : { opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.35, delay: reduce ? 0 : Math.min(n * 0.06, 0.3) }}
                className="h-full"
              >
                <CourseCard item={i} />
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
        {shown.length === 0 && (
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} data-empty className="py-16 text-center text-mist">
            {copy.noResults}
          </motion.p>
        )}
      </section>
    </>
  );
}
