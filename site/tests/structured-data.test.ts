import { test, expect } from "vitest";
import { article, course, event, faqPage, jsonLd, organization, website } from "@/lib/structured-data";

test("organization and website search", () => {
  expect(organization("Sport science")).toMatchObject({ "@type": "Organization", name: "Peak Performers", description: "Sport science" });
  const w = website("ar") as { potentialAction: { target: string } };
  expect(w.potentialAction.target).toMatch(/\/ar\/search\?q=\{search_term_string\}$/);
});

test("courses carry their real price: free, full or discounted", () => {
  const base = { slug: "s", title: "T", summary: "S", format: ["online"], certificate: true };
  expect(course({ ...base, free: true }, "en")).toMatchObject({ "@type": "Course", offers: { price: 0, category: "Free" }, hasCourseInstance: { courseMode: "Online" }, educationalCredentialAwarded: "Certificate of completion" });
  expect(course({ ...base, free: false, priceEgp: 3600, discountPercent: 25 }, "en", "2026-10-25")).toMatchObject({ offers: { price: 2700, priceCurrency: "EGP" } });
  expect(course({ ...base, free: false, format: ["online", "in-person"] }, "en")).not.toHaveProperty("offers");
});

test("events need a full date; online and in-person locations differ", () => {
  const e = { id: "e1", title: "Workshop", summary: "S", month: "2026-11", mode: "online" as const, venue: "", image: "" };
  expect(event(e, "en")).toBeNull();
  expect(event({ ...e, day: 7 }, "en")).toMatchObject({ startDate: "2026-11-07", location: { "@type": "VirtualLocation" } });
  expect(event({ ...e, day: 7, mode: "in-person", venue: "X7 Plus, Cairo" }, "en")).toMatchObject({ location: { "@type": "Place", name: "X7 Plus, Cairo" } });
});

test("FAQ keeps only answered questions, and nothing is emitted without any", () => {
  expect(faqPage([{ question: "Pay?", answer: "" }])).toBeNull();
  expect(faqPage([{ question: "Gym?", answer: "No." }, { question: "Pay?", answer: "" }])).toMatchObject({ mainEntity: [{ name: "Gym?" }] });
});

test("articles and safe embedding", () => {
  expect(article({ id: "a", title: "T", summary: "S", image: "/photos/x.webp", author: "Kamal", date: "2026-10-01" }, "en")).toMatchObject({ "@type": "Article", datePublished: "2026-10-01", author: { name: "Kamal" } });
  expect(jsonLd({ x: "</script><script>alert(1)</script>" })).not.toContain("</script>");
});
