/** A small line chart of one number over the weeks (weight, waist). Plain SVG, no script. */
export function TrendChart({ points, unit, label }: { points: { week: string; value: number }[]; unit: string; label: string }) {
  if (points.length < 2) return null;
  const w = 320;
  const h = 110;
  const pad = 14;
  const values = points.map((p) => p.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const x = (i: number) => pad + (i * (w - pad * 2)) / (points.length - 1);
  const y = (v: number) => h - pad - ((v - min) / span) * (h - pad * 2);
  const d = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(" ");
  return (
    <figure className="border border-white/10 bg-navy-deep p-4" data-trend={label}>
      <figcaption className="flex justify-between text-[13px] text-mist">
        <span>{label}</span>
        <span style={{ direction: "ltr" }}>
          {min}–{max} {unit}
        </span>
      </figcaption>
      <svg viewBox={`0 0 ${w} ${h}`} className="mt-2 h-[110px] w-full" role="img" aria-label={`${label}: ${points.map((p) => `${p.value} ${unit}`).join(", ")}`} style={{ direction: "ltr" }}>
        <path d={d} fill="none" stroke="#F0B82E" strokeWidth="2.5" strokeLinejoin="round" />
        {points.map((p, i) => (
          <circle key={p.week} cx={x(i)} cy={y(p.value)} r="3.5" fill="#F0B82E" />
        ))}
      </svg>
    </figure>
  );
}
