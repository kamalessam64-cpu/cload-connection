import { test, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";

afterEach(cleanup);
import { cn } from "@/lib/utils";
import { Hero1 } from "@/components/ui/hero-1";
import { Button } from "@/components/ui/button";

test("cn merges tailwind classes with the last one winning", () => {
  expect(cn("px-2 py-1", "px-4")).toBe("py-1 px-4");
});

test("Button renders its variant classes", () => {
  render(<Button variant="gold">Go</Button>);
  expect(screen.getByRole("button", { name: "Go" }).className).toContain("bg-gold");
});

test("Hero1 shows custom copy, filters through the search box and pills", () => {
  const onSearch = vi.fn();
  const onPick = vi.fn();
  render(
    <Hero1
      badge="New"
      title="Courses"
      subtitle="Find one"
      placeholder="Search courses"
      suggestions={["Free", "Series"]}
      onSearch={onSearch}
      onSuggestion={onPick}
      showHeader={false}
    />,
  );
  expect(screen.getByRole("heading", { name: "Courses" })).toBeTruthy();
  fireEvent.change(screen.getByPlaceholderText("Search courses"), { target: { value: "strength" } });
  expect(onSearch).toHaveBeenLastCalledWith("strength");
  fireEvent.click(screen.getByRole("button", { name: "Series" }));
  expect(onPick).toHaveBeenCalledWith("Series");
});

test("Hero1 default export still renders the original demo copy", async () => {
  const mod = await import("@/components/ui/hero-1");
  render(<mod.default />);
  expect(screen.getByRole("heading", { level: 1 })).toBeTruthy();
});
