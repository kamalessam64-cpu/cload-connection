"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

/** Shows a link with a copy button (for a coach's invite link). */
export function CopyLink({ url, copyLabel, copiedLabel }: { url: string; copyLabel: string; copiedLabel: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <code className="min-w-0 flex-1 truncate border-2 border-white/15 bg-navy px-4 py-3 text-[15px] text-white" dir="ltr" data-invite-url>
        {url}
      </code>
      <button
        type="button"
        className="btn-solid !min-h-[48px]"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          } catch {}
        }}
      >
        {copied ? <Check className="h-5 w-5" aria-hidden="true" /> : <Copy className="h-5 w-5" aria-hidden="true" />}
        {copied ? copiedLabel : copyLabel}
      </button>
    </div>
  );
}
