import { test, expect, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children, locale: _l, ...rest }: { href: string; children: React.ReactNode; locale?: string }) => (
    <a href={String(href)} {...rest}>
      {children}
    </a>
  ),
  usePathname: () => "/",
  useRouter: () => ({ push: vi.fn() }),
}));

import { MegaHeader, type MegaGroup } from "@/components/nav/MegaHeader";

const groups: MegaGroup[] = [
  { id: "branches", label: "Branches", href: "/#branches", links: [{ href: "/branches/academy", label: "Academy", description: "Courses for coaches" }] },
  { id: "education", label: "Education", href: "/courses", links: [{ href: "/courses", label: "Courses" }, { href: "/hub", label: "Knowledge hub" }] },
  { id: "events", label: "Events", href: "/events" },
];
const copy = { menu: "Menu", close: "Close", search: "Search", searchPlaceholder: "Search", searchGo: "Go", join: "Join Peak", mainNav: "Main", utilityNav: "Quick links", seeAll: "See all" };

function renderHeader() {
  return render(<MegaHeader groups={groups} utility={[{ href: "/contact", label: "Contact" }]} localeSwitch={<span>EN</span>} copy={copy} />);
}

test("renders the logo once, the utility links and a join button", () => {
  renderHeader();
  expect(screen.getAllByAltText("Peak Performers")).toHaveLength(1);
  expect(screen.getByText("Contact")).toBeTruthy();
  expect(screen.getByText("Join Peak")).toBeTruthy();
  expect(screen.getByRole("link", { name: "Events" })).toBeTruthy();
});

test("a menu with links opens its panel and lists them", () => {
  const { container } = renderHeader();
  const trigger = container.querySelector('[data-mega-trigger="education"]') as HTMLButtonElement;
  expect(trigger.getAttribute("aria-expanded")).toBe("false");
  fireEvent.click(trigger);
  expect(trigger.getAttribute("aria-expanded")).toBe("true");
  const panel = container.querySelector('[data-mega-panel="education"]')!;
  expect(panel.textContent).toContain("Knowledge hub");
});

test("the search button opens a search box", () => {
  const { container } = renderHeader();
  fireEvent.click(container.querySelector("[data-search-open]")!);
  expect(screen.getByRole("dialog", { name: "Search" })).toBeTruthy();
});

test("logo is a transparent PNG", async () => {
  const { readFileSync } = await import("node:fs");
  const buf = readFileSync("public/brand/logo.png");
  expect(buf.subarray(1, 4).toString()).toBe("PNG");
  expect(buf[25]).toBe(6); // PNG color type 6 = RGBA
});
