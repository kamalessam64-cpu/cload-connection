"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";

/** A private progress photo. The client who took it can delete it for good. */
export function CheckinPhoto({ mediaId, label, canDelete, deleteLabel, confirmText }: { mediaId: number; label: string; canDelete?: boolean; deleteLabel?: string; confirmText?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <figure className="relative" data-checkin-photo={mediaId}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/api/checkins/photo/${mediaId}`} alt={label} loading="lazy" className="aspect-[3/4] w-full border border-white/10 bg-navy object-cover" />
      <figcaption className="mt-1 text-center text-[12px] text-ash">{label}</figcaption>
      {canDelete && (
        <button
          type="button"
          aria-label={`${deleteLabel} (${label})`}
          disabled={busy}
          onClick={async () => {
            if (!window.confirm(confirmText)) return;
            setBusy(true);
            await fetch(`/api/checkins/photo/${mediaId}`, { method: "DELETE" });
            router.refresh();
          }}
          className="absolute end-1.5 top-1.5 bg-navy/80 p-1.5 text-white hover:text-red-300 disabled:opacity-50"
          data-delete-photo
        >
          <Trash2 className="h-4 w-4" />
        </button>
      )}
    </figure>
  );
}
