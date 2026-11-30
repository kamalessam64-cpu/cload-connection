import { test, expect } from "vitest";

function lum(hex: string) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function ratio(a: string, b: string) {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

test.each([
  ["#FFFFFF", "body text"],
  ["#B8C4D6", "mist text"],
  ["#8593AB", "ash text"],
  ["#F0B82E", "gold text"],
  ["#5CC8FF", "sky label"],
])("%s on navy meets WCAG AA (4.5:1) for %s", (fg) => {
  expect(ratio(fg, "#07122E")).toBeGreaterThanOrEqual(4.5);
});

test("navy text on gold pill meets AA", () => {
  expect(ratio("#07122E", "#F0B82E")).toBeGreaterThanOrEqual(4.5);
});
