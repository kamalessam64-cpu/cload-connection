import { INSTAGRAM_URL } from "@/content/branches";
import { coursePricing, type PriceInput } from "./pricing";
import { SITE_URL } from "./seo";

/**
 * Schema.org data that search engines read to show richer results (course details, event dates, FAQ answers,
 * the organization's name and logo). Built only from what the page itself shows, never more.
 */

type Lang = "ar" | "en";
type Json = Record<string, unknown>;
const abs = (path: string) => (path.startsWith("http") ? path : `${SITE_URL.replace(/\/$/, "")}${path.startsWith("/") ? "" : "/"}${path}`);
const ORG_ID = () => `${abs("/")}#organization`;

export function organization(description: string): Json {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": ORG_ID(),
    name: "Peak Performers",
    url: abs("/"),
    logo: abs("/icon.png"),
    description,
    sameAs: [INSTAGRAM_URL],
  };
}

export function website(lang: Lang): Json {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Peak Performers",
    url: abs(`/${lang}`),
    inLanguage: lang,
    publisher: { "@id": ORG_ID() },
    potentialAction: { "@type": "SearchAction", target: `${abs(`/${lang}/search`)}?q={search_term_string}`, "query-input": "required name=search_term_string" },
  };
}

export function course(c: PriceInput & { slug: string; title: string; summary: string; format: string[]; certificate: boolean }, lang: Lang, today?: string): Json {
  const p = coursePricing(c, today);
  const price = p.kind === "free" ? 0 : p.kind === "full" || p.kind === "discount" ? p.price : undefined;
  const mode = c.format.includes("online") && c.format.length === 1 ? "Online" : c.format.includes("online") ? "Blended" : "Onsite";
  return {
    "@context": "https://schema.org",
    "@type": "Course",
    name: c.title,
    description: c.summary,
    url: abs(`/${lang}/courses/${c.slug}`),
    inLanguage: lang,
    provider: { "@type": "Organization", "@id": ORG_ID(), name: "Peak Performers", sameAs: abs("/") },
    ...(c.certificate ? { educationalCredentialAwarded: "Certificate of completion" } : {}),
    hasCourseInstance: { "@type": "CourseInstance", courseMode: mode },
    ...(price !== undefined ? { offers: { "@type": "Offer", category: price === 0 ? "Free" : "Paid", price, priceCurrency: "EGP", url: abs(`/${lang}/courses/${c.slug}`) } } : {}),
  };
}

/** An event, only when it has a full date (a month alone is not a date search engines accept). */
export function event(e: { id: string; title: string; summary: string; month: string; day?: number; mode: "online" | "in-person" | "hybrid"; venue: string; priceEgp?: number; image: string }, lang: Lang): Json | null {
  if (!e.day || !/^\d{4}-\d{2}$/.test(e.month)) return null;
  const date = `${e.month}-${String(e.day).padStart(2, "0")}`;
  const online = { "@type": "VirtualLocation", url: abs(`/${lang}/events/${e.id}`) };
  const place = { "@type": "Place", name: e.venue || "Peak Performers", address: e.venue || "Egypt" };
  return {
    "@context": "https://schema.org",
    "@type": "Event",
    name: e.title,
    description: e.summary,
    startDate: date,
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: `https://schema.org/${e.mode === "online" ? "OnlineEventAttendanceMode" : e.mode === "hybrid" ? "MixedEventAttendanceMode" : "OfflineEventAttendanceMode"}`,
    location: e.mode === "online" ? online : e.mode === "hybrid" ? [place, online] : place,
    ...(e.image ? { image: [abs(e.image)] } : {}),
    organizer: { "@type": "Organization", "@id": ORG_ID(), name: "Peak Performers", url: abs("/") },
    ...(e.priceEgp !== undefined ? { offers: { "@type": "Offer", price: e.priceEgp, priceCurrency: "EGP", url: abs(`/${lang}/events/${e.id}`), availability: "https://schema.org/InStock" } } : {}),
  };
}

export function faqPage(items: { question: string; answer: string }[]): Json | null {
  const list = items.filter((q) => q.question.trim() && q.answer.trim());
  if (!list.length) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: list.map((q) => ({ "@type": "Question", name: q.question, acceptedAnswer: { "@type": "Answer", text: q.answer } })),
  };
}

export function article(a: { id: string; title: string; summary: string; image: string; author: string; date: string }, lang: Lang): Json {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: a.title.slice(0, 110),
    description: a.summary,
    url: abs(`/${lang}/hub/${a.id}`),
    inLanguage: lang,
    ...(a.image ? { image: [abs(a.image)] } : {}),
    ...(a.date ? { datePublished: a.date } : {}),
    author: a.author ? { "@type": "Person", name: a.author } : { "@type": "Organization", "@id": ORG_ID(), name: "Peak Performers" },
    publisher: { "@type": "Organization", "@id": ORG_ID(), name: "Peak Performers", logo: { "@type": "ImageObject", url: abs("/icon.png") } },
  };
}

/** Safe to place inside a script tag: "<" cannot close the tag early. */
export const jsonLd = (data: Json | Json[]) => JSON.stringify(data).replace(/</g, "\\u003c");
