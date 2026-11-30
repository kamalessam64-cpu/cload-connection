"use client";

import { useEffect, useRef } from "react";
import { buildPeakPoints } from "@/lib/particles";

function drawFrame(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, pts: ReturnType<typeof buildPeakPoints>) {
  ctx.clearRect(0, 0, w, h);
  ctx.lineWidth = 1.2;
  for (const [i, p] of pts.entries()) {
    const drift = Math.sin(t / 1600 + i) * 2.5;
    const cx = p.x * w + drift;
    const cy = p.y * h + Math.cos(t / 1900 + i) * 2.5;
    const s = 3.5 + (i % 4);
    ctx.strokeStyle = p.color;
    ctx.globalAlpha = 0.35 + ((i * 37) % 60) / 100;
    ctx.beginPath();
    ctx.moveTo(cx, cy - s);
    ctx.lineTo(cx + s, cy + s);
    ctx.lineTo(cx - s, cy + s);
    ctx.closePath();
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

export function ParticleHero() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const narrow = window.innerWidth < 768;
    const pts = buildPeakPoints(narrow ? 350 : 900, 11);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let stopped = false;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = canvas.clientWidth * dpr;
      canvas.height = canvas.clientHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const loop = (t: number) => {
      if (stopped) return;
      if (!document.hidden) drawFrame(ctx, canvas.clientWidth, canvas.clientHeight, t, pts);
      raf = requestAnimationFrame(loop);
    };

    if (reduce) {
      drawFrame(ctx, canvas.clientWidth, canvas.clientHeight, 0, pts);
    } else {
      raf = requestAnimationFrame(loop);
    }

    const onResize = () => {
      resize();
      if (reduce) drawFrame(ctx, canvas.clientWidth, canvas.clientHeight, 0, pts);
    };
    window.addEventListener("resize", onResize);
    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className="h-full w-full" />;
}
