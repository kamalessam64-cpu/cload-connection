import { cn } from "@/lib/utils";

/** What the price area shows. Built on the server from lib/pricing so cards and the enroll box agree. */
export type PriceView = {
  kind: "free" | "none" | "full" | "discount";
  /** Final price, or the free label. */
  label: string;
  was?: string;
  wasLabel?: string;
  percent?: number;
  offLabel?: string;
  until?: string;
};

/** The red corner sign on a course cover: "-25%" for a discount, the free label for free courses. */
export function DealBadge({ price, className }: { price: PriceView; className?: string }) {
  if (price.kind === "discount" && price.percent) {
    return (
      <span
        data-discount-badge={price.percent}
        aria-label={`${price.percent}% ${price.offLabel ?? ""}`.trim()}
        className={cn("deal-pop inline-flex items-center rounded-[6px] bg-red-600 px-3 py-1.5 text-[15px] font-extrabold leading-none text-white shadow-[0_8px_24px_-6px_rgba(220,38,38,0.7)] ring-2 ring-white/80", className)}
      >
        <bdi dir="ltr">-{price.percent}%</bdi>
      </span>
    );
  }
  if (price.kind === "free") {
    return (
      <span data-free-badge className={cn("deal-pop inline-flex items-center rounded-[6px] bg-emerald-500 px-3 py-1.5 text-[14px] font-extrabold uppercase leading-none text-navy ring-2 ring-white/80", className)}>
        {price.label}
      </span>
    );
  }
  return null;
}

/** Price line: the final price, and for a discount the old price struck through in red. */
export function PriceTag({ price, size = "md" }: { price: PriceView; size?: "md" | "lg" }) {
  if (price.kind === "none") return null;
  const big = size === "lg" ? "text-[30px]" : "text-[20px]";
  return (
    <div data-price={price.kind} className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
      {size === "lg" && price.kind === "discount" ? <DealBadge price={price} className="mb-3 basis-auto" /> : null}
      {size === "lg" && price.kind === "discount" ? <span className="basis-full" /> : null}
      <span className={cn(big, "font-bold leading-none", price.kind === "free" ? "text-emerald-400" : "text-gold")}>{price.label}</span>
      {price.kind === "discount" && (
        <>
          <span className="text-[14px] text-ash">
            {price.wasLabel} <s data-price-was className="text-red-400 decoration-red-500 decoration-2">{price.was}</s>
          </span>
        </>
      )}
      {price.until && <span data-price-until className="basis-full text-[13px] text-red-300">{price.until}</span>}
    </div>
  );
}
