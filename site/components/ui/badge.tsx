import { cn } from "@/lib/utils";

export function Badge({ className, tone = "plain", ...props }: React.HTMLAttributes<HTMLSpanElement> & { tone?: "plain" | "gold" | "sky" | "muted" }) {
  const tones = {
    plain: "border-white/30 text-white/90",
    gold: "border-gold text-gold",
    sky: "border-sky/60 text-sky",
    muted: "border-white/15 text-ash",
  };
  return <span className={cn("inline-flex items-center rounded-full border px-3 py-1 text-[12px]", tones[tone], className)} {...props} />;
}
