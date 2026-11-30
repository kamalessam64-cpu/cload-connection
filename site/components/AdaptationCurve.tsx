"use client";

import { useState } from "react";

export type CurveLabels = {
  title: string;
  hint: string;
  baseline: string;
  phases: Record<Phase, { name: string; text: string }>;
};

type Phase = "fatigue" | "recovery" | "supercompensation" | "detraining";

const POINTS: Record<Phase, { x: number; y: number }> = {
  fatigue: { x: 150, y: 232 },
  recovery: { x: 240, y: 122 },
  supercompensation: { x: 325, y: 78 },
  detraining: { x: 470, y: 168 },
};

const ORDER: Phase[] = ["fatigue", "recovery", "supercompensation", "detraining"];

const PATH = "M20 150 L80 150 C110 150 120 232 150 232 C190 232 200 150 240 122 C275 96 295 78 325 78 C375 78 420 130 470 168 L500 176";

export function AdaptationCurve({ labels }: { labels: CurveLabels }) {
  const [active, setActive] = useState<Phase>("supercompensation");
  const p = POINTS[active];

  return (
    <div className="w-full">
      <p className="mb-2 max-w-[420px] text-[20px] font-normal leading-snug text-white md:text-[24px]">{labels.title}</p>
      <svg viewBox="0 0 520 280" className="w-full" role="group" aria-label={labels.title}>
        <defs>
          <linearGradient id="curveGlow" x1="0" x2="1">
            <stop offset="0" stopColor="#2F8CFF" />
            <stop offset="0.6" stopColor="#5CC8FF" />
            <stop offset="1" stopColor="#F0B82E" />
          </linearGradient>
        </defs>

        <line x1="20" y1="150" x2="500" y2="150" stroke="#8593AB" strokeWidth="1" strokeDasharray="4 6" />
        <text x="20" y="140" fontSize="12" fill="#8593AB" style={{ direction: "ltr" }}>{labels.baseline}</text>

        <path d={PATH} pathLength={1} fill="none" stroke="url(#curveGlow)" strokeWidth="3" strokeLinecap="round" className="curve-draw" />

        {/* active phase guide */}
        <line x1={p.x} y1={p.y} x2={p.x} y2="262" stroke="#F0B82E" strokeWidth="1" strokeDasharray="2 5" opacity="0.6" />
        <circle cx={p.x} cy={p.y} r="16" fill="#F0B82E" opacity="0.16" className="curve-pulse" />

        {ORDER.map((k) => (
          <g
            key={k}
            tabIndex={0}
            role="button"
            aria-pressed={active === k}
            aria-label={labels.phases[k].name}
            onMouseEnter={() => setActive(k)}
            onFocus={() => setActive(k)}
            onClick={() => setActive(k)}
            className="cursor-pointer outline-none [&:focus-visible>circle:first-child]:stroke-white"
          >
            <circle cx={POINTS[k].x} cy={POINTS[k].y} r="18" fill="transparent" stroke="transparent" strokeWidth="2" />
            <circle cx={POINTS[k].x} cy={POINTS[k].y} r={active === k ? 7 : 5} fill={active === k ? "#F0B82E" : "#07122E"} stroke="#F0B82E" strokeWidth="2" style={{ transition: "r 160ms" }} />
          </g>
        ))}
      </svg>

      <div className="mt-2 min-h-[84px]" aria-live="polite">
        <p className="text-[22px] font-normal text-gold">{labels.phases[active].name}</p>
        <p className="mt-1 max-w-[420px] text-mist">{labels.phases[active].text}</p>
      </div>
      <p className="mt-3 text-[13px] text-ash">{labels.hint}</p>
    </div>
  );
}
