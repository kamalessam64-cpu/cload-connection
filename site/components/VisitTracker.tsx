"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

/** Sends one anonymous page view per page. Skipped when the browser asks not to be tracked. */
export function VisitTracker() {
  const pathname = usePathname();
  const first = useRef(true);

  useEffect(() => {
    const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
    if (nav.doNotTrack === "1" || nav.globalPrivacyControl) return;
    // the outside referrer only matters on the first page of a visit
    const ref = first.current ? document.referrer : "";
    first.current = false;
    const body = JSON.stringify({ path: pathname, ref });
    try {
      if (!navigator.sendBeacon?.("/api/track", new Blob([body], { type: "application/json" }))) {
        void fetch("/api/track", { method: "POST", body, keepalive: true });
      }
    } catch {}
  }, [pathname]);

  return null;
}
