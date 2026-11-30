"use client";

import { useEffect, useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";

type Size = "s" | "m" | "l";
const KEY = "peak-reader-size";
const EVENT = "peak-reader-size";

// kept in memory too, so the buttons still work when the browser blocks storage
let memory: Size = "m";

function read(): Size {
  try {
    const v = localStorage.getItem(KEY);
    if (v === "s" || v === "m" || v === "l") return v;
  } catch {}
  return memory;
}

function write(size: Size) {
  memory = size;
  try {
    localStorage.setItem(KEY, size);
  } catch {}
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** Smaller, normal or larger article text. The choice is remembered on this device only. */
export function ReaderSize({ target, label, sizes }: { target: string; label: string; sizes: Record<Size, string> }) {
  const size = useSyncExternalStore(subscribe, read, () => "m" as Size);

  useEffect(() => {
    document.getElementById(target)?.setAttribute("data-size", size);
  }, [size, target]);

  return (
    <div role="group" aria-label={label} className="flex items-center gap-1" data-reader-size>
      <span className="me-2 text-[13px] text-ash">{label}</span>
      {(["s", "m", "l"] as Size[]).map((s, i) => (
        <button
          key={s}
          type="button"
          aria-pressed={size === s}
          aria-label={sizes[s]}
          onClick={() => write(s)}
          className={cn("grid h-9 w-9 place-items-center border-2 font-bold transition-colors", size === s ? "border-gold bg-gold text-navy" : "border-white/20 text-white hover:border-gold")}
          style={{ fontSize: 13 + i * 3 }}
        >
          A
        </button>
      ))}
    </div>
  );
}
