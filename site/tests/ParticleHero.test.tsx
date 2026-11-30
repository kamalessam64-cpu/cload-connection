import { test, expect, vi, beforeEach } from "vitest";
import { render } from "@testing-library/react";
import { ParticleHero } from "@/components/ParticleHero";

const ctx = new Proxy({}, { get: () => () => {}, set: () => true });

beforeEach(() => {
  HTMLCanvasElement.prototype.getContext = vi.fn(() => ctx) as never;
});

function mockMotion(reduce: boolean) {
  window.matchMedia = vi.fn().mockImplementation((q: string) => ({
    matches: reduce && q.includes("reduce"),
    media: q,
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as never;
}

test("reduced motion renders a static frame with no animation loop", () => {
  mockMotion(true);
  const raf = vi.spyOn(window, "requestAnimationFrame");
  render(<ParticleHero />);
  expect(raf).not.toHaveBeenCalled();
});

test("normal motion starts the animation loop", () => {
  mockMotion(false);
  const raf = vi.spyOn(window, "requestAnimationFrame").mockReturnValue(1);
  render(<ParticleHero />);
  expect(raf).toHaveBeenCalled();
});
