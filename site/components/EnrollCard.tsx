"use client";

import { useActionState } from "react";
import { PriceTag, type PriceView } from "./PriceTag";
import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2, Clock } from "lucide-react";
import { requestSeatAction, type SeatResult } from "@/app/[locale]/courses/actions";
import { PillButton } from "@/components/PillButton";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Link } from "@/i18n/navigation";

export type EnrollState =
  | { kind: "open"; href: string; label: string; progress?: { done: number; total: number; percent: number } }
  | { kind: "signin"; href: string; label: string }
  | { kind: "request"; previous?: "pending" | "declined" | "approved" }
  | { kind: "ask"; label: string };

export type EnrollCopy = {
  includes: string;
  requestSeat: string;
  notePlaceholder: string;
  sending: string;
  pending: string;
  declined: string;
  askQuestion: string;
  progress: string;
};

export function EnrollCard({
  courseId,
  locale,
  slug,
  price,
  status,
  includes,
  state,
  copy,
}: {
  courseId: number;
  locale: string;
  slug: string;
  price: PriceView;
  status: string;
  includes: string[];
  state: EnrollState;
  copy: EnrollCopy;
}) {
  const [result, action, pending] = useActionState<SeatResult, FormData>(requestSeatAction.bind(null, courseId, locale, slug), {});
  const seat = result.status ?? (state.kind === "request" ? state.previous : undefined);

  return (
    <motion.aside
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
      data-enroll
      className="rounded-[24px] border-[1.5px] border-gold/60 bg-navy-deep/90 p-7 shadow-[0_30px_80px_-40px_rgba(47,140,255,0.45)] backdrop-blur lg:sticky lg:top-24"
    >
      <PriceTag price={price} size="lg" />
      <p className="mt-3 text-[14px] text-ash">{status}</p>

      <div className="mt-6">
        {state.kind === "open" && (
          <div className="grid gap-4">
            {state.progress && (
              <div>
                <p className="mb-2 text-[13px] text-ash">
                  {copy.progress}: {state.progress.done}/{state.progress.total}
                </p>
                <Progress value={state.progress.percent} label={copy.progress} />
              </div>
            )}
            <PillButton href={state.href}>{state.label}</PillButton>
          </div>
        )}

        {(state.kind === "signin" || state.kind === "ask") && (
          <PillButton href={state.kind === "signin" ? state.href : "/contact?branch=academy"}>{state.label}</PillButton>
        )}

        {state.kind === "request" && (
          <AnimatePresence mode="wait">
            {seat === "pending" ? (
              <motion.p key="pending" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} data-seat="pending" className="flex gap-3 rounded-[16px] bg-gold/10 p-4 text-[15px] text-white">
                <Clock className="mt-0.5 h-5 w-5 shrink-0 text-gold" aria-hidden="true" />
                {copy.pending}
              </motion.p>
            ) : seat === "approved" || result.status === "enrolled" ? (
              <motion.p key="ok" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-3 text-[15px] text-white">
                <CheckCircle2 className="h-5 w-5 text-gold" aria-hidden="true" />
              </motion.p>
            ) : (
              <motion.form key="form" action={action} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="grid gap-3">
                {seat === "declined" && <p className="text-[14px] text-ash">{copy.declined}</p>}
                <textarea
                  name="note"
                  maxLength={1000}
                  placeholder={copy.notePlaceholder}
                  className="min-h-[84px] w-full rounded-[16px] bg-navy px-4 py-3 text-[14px] text-white placeholder:text-ash outline-none focus:ring-1 focus:ring-gold"
                />
                <Button type="submit" disabled={pending} data-request-seat>
                  {pending ? copy.sending : copy.requestSeat}
                </Button>
              </motion.form>
            )}
          </AnimatePresence>
        )}
      </div>

      {includes.length > 0 && (
        <div className="mt-7 border-t border-white/10 pt-6">
          <p className="mb-3 text-[14px] font-semibold text-white">{copy.includes}</p>
          <ul className="grid gap-2.5 text-[14px] text-mist">
            {includes.map((x) => (
              <li key={x} className="flex gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
                {x}
              </li>
            ))}
          </ul>
        </div>
      )}

      <Link href="/contact?branch=academy" className="mt-6 inline-block text-[14px] text-sky underline-offset-4 hover:underline">
        {copy.askQuestion}
      </Link>
    </motion.aside>
  );
}
