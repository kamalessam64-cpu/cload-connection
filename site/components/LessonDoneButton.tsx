"use client";

import { useOptimistic, useTransition } from "react";
import { Check } from "lucide-react";
import { setDoneAction } from "@/app/[locale]/learn/actions";
import { cn } from "@/lib/utils";

export function LessonDoneButton({
  lessonId,
  initialDone,
  locale,
  slug,
  labels,
}: {
  lessonId: number;
  initialDone: boolean;
  locale: string;
  slug: string;
  labels: { markDone: string; done: string };
}) {
  const [done, setDone] = useOptimistic(initialDone, (_cur, next: boolean) => next);
  const [pending, start] = useTransition();

  return (
    <button
      type="button"
      data-done={done}
      disabled={pending}
      onClick={() =>
        start(async () => {
          setDone(!done);
          await setDoneAction(lessonId, !done, locale, slug);
        })
      }
      className={cn(
        "inline-flex items-center gap-2 rounded-full px-6 py-3 text-[14px] font-semibold transition-colors",
        done ? "bg-gold text-navy" : "border border-white/30 text-white hover:border-gold",
      )}
    >
      <Check className={cn("h-4 w-4 transition-opacity", done ? "opacity-100" : "opacity-40")} aria-hidden="true" />
      {done ? labels.done : labels.markDone}
    </button>
  );
}
