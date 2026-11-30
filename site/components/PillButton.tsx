import { Link } from "@/i18n/navigation";

export function PillButton({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      data-pill
      className="shine relative overflow-hidden inline-block rounded-[24px] bg-gold px-[18px] py-[14px] text-[14px] font-semibold uppercase tracking-[0.025em] text-navy transition-colors hover:bg-gold-bright"
    >
      {children}
    </Link>
  );
}
