"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { VideoPlayer } from "@/components/VideoPlayer";

/** A private form-check video. The client who sent it can delete it for good. */
export function CheckinVideo({ mediaId, label, canDelete, deleteLabel, confirmText }: { mediaId: number; label: string; canDelete?: boolean; deleteLabel?: string; confirmText?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <figure className="relative" data-checkin-video={mediaId}>
      <VideoPlayer value={`/api/media/${mediaId}`} title={label} className="max-h-[420px] border border-white/10" />
      <figcaption className="mt-1 flex items-center justify-between gap-2 text-[12px] text-ash">
        {label}
        {canDelete && (
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              if (!window.confirm(confirmText)) return;
              setBusy(true);
              await fetch(`/api/checkins/photo/${mediaId}`, { method: "DELETE" });
              router.refresh();
            }}
            className="inline-flex min-h-[44px] items-center gap-1 px-2 text-ash hover:text-red-300 disabled:opacity-50"
            data-delete-video
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" /> {deleteLabel}
          </button>
        )}
      </figcaption>
    </figure>
  );
}
