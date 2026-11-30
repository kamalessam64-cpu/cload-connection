import type { MetadataRoute } from "next";

/**
 * Makes the site installable: on a phone, "Add to Home Screen" (or the install prompt) gives a Peak icon
 * that opens full screen, like an app. Shortcuts jump straight to training, nutrition and the check-in.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Peak Performers",
    short_name: "Peak",
    description: "Education, coaching and programs built on sport science. تعليم وتدريب وبرامج مبنية على علوم الرياضة.",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#07122E",
    theme_color: "#07122E",
    lang: "ar",
    dir: "auto",
    categories: ["health", "fitness", "education", "sports"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "تدريبي | My training", short_name: "Training", url: "/ar/train", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "التغذية | Nutrition", short_name: "Nutrition", url: "/ar/train/nutrition", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "المتابعة الأسبوعية | Check-in", short_name: "Check-in", url: "/ar/train/checkin", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
