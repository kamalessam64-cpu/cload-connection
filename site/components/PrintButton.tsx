"use client";

import { Download } from "lucide-react";

export function PrintButton({ label }: { label: string }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      data-print
      className="no-print inline-flex items-center gap-2 rounded-full bg-gold px-6 py-3 text-[14px] font-semibold uppercase tracking-[0.025em] text-navy hover:bg-gold-bright"
    >
      <Download className="h-4 w-4" aria-hidden="true" />
      {label}
    </button>
  );
}
