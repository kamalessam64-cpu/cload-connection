import { test, expect } from "vitest";
import en from "@/messages/en.json";
import ar from "@/messages/ar.json";

function keys(o: Record<string, unknown>, p = ""): string[] {
  return Object.entries(o).flatMap(([k, v]) =>
    typeof v === "object" && v !== null ? keys(v as Record<string, unknown>, `${p}${k}.`) : [`${p}${k}`],
  );
}

test("ar and en have exactly the same message keys", () => {
  expect(keys(ar).sort()).toEqual(keys(en).sort());
});
