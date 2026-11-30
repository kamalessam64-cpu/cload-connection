import type { Metadata } from "next";
import { routing } from "@/i18n/routing";

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3417";

export const PAGE_PATHS = [
  "",
  "/science",
  "/contact",
  "/hub",
  "/events",
  "/careers",
  "/privacy",
  "/courses",
  "/courses/performance-training-series",
  "/courses/advanced-program-design",
  "/courses/science-behind-strength",
  "/branches/academy",
  "/branches/facilities",
  "/branches/corporate",
  "/branches/coaching",
  "/coaching",
];

/** image: the picture shown when the page is shared (WhatsApp, Facebook, LinkedIn). Defaults to Peak's share image. */
export function pageMetadata(locale: string, path: string, title: string, description: string, image = "/og.png"): Metadata {
  return {
    metadataBase: new URL(SITE_URL),
    title,
    description,
    alternates: {
      canonical: `/${locale}${path}`,
      languages: Object.fromEntries(routing.locales.map((l) => [l, `/${l}${path}`])),
    },
    openGraph: { title, description, locale: locale === "ar" ? "ar_EG" : "en_US", type: "website", siteName: "Peak Performers", images: [{ url: image }] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}
