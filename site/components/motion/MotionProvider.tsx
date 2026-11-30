"use client";

import { LazyMotion } from "motion/react";

// the animation engine is fetched after the page has shown, instead of in the first download
const features = () => import("motion/react").then((mod) => mod.domMax);

/** Lets the header and section reveals animate without making the first page load heavier. */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return <LazyMotion features={features}>{children}</LazyMotion>;
}
