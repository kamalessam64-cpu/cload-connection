const s = { fill: "none", strokeWidth: 1.5, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

/** Small outline illustration for a course card. variant: 0 series, 1 program design, 2 strength science. */
export function CourseArt({ variant }: { variant: number }) {
  return (
    <svg viewBox="0 0 300 180" className="h-full w-full" aria-hidden="true">
      {variant === 0 && (
        <g>
          <path d="M30 150 L100 50 L140 105 L190 30 L270 150 Z" stroke="#F0B82E" {...s} />
          <path d="M70 150 L120 85 L150 125 L190 70 L235 150" stroke="#5CC8FF" {...s} opacity="0.7" />
          <path d="M120 150 L190 105" stroke="#fff" {...s} opacity="0.4" />
        </g>
      )}
      {variant === 1 && (
        <g>
          <path d="M40 150 V120 H90 V150 M90 120 V95 H140 V150 M140 95 V65 H190 V150 M190 65 V35 H240 V150" stroke="#F0B82E" {...s} />
          <path d="M40 150 H260" stroke="#5CC8FF" {...s} opacity="0.7" />
          <path d="M60 110 L110 82 L160 52 L220 24" stroke="#fff" {...s} opacity="0.6" />
        </g>
      )}
      {variant === 2 && (
        <g>
          <path d="M30 140 C80 140 90 50 150 50 C200 50 220 110 270 110" stroke="#5CC8FF" {...s} />
          <circle cx="150" cy="50" r="6" fill="#F0B82E" />
          <path d="M60 30 V150 M60 150 H270" stroke="#F0B82E" {...s} opacity="0.5" />
        </g>
      )}
    </svg>
  );
}
