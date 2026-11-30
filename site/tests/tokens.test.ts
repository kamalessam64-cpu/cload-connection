import { test, expect } from "vitest";
import { readFileSync } from "node:fs";

const css = readFileSync("app/globals.css", "utf8");

test("globals.css defines Peak navy and gold", () => {
  expect(css).toContain("--color-navy: #07122E");
  expect(css).toContain("--color-gold: #F0B82E");
});

test("globals.css never uses alert red", () => {
  expect(css.toUpperCase()).not.toContain("#FF2D3B");
});
