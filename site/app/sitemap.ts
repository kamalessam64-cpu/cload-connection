import type { MetadataRoute } from "next";
import { routing } from "@/i18n/routing";
import { getArticles, getEvents, getOpenJobs } from "@/lib/content";
import { listCourses } from "@/lib/repo";
import { PAGE_PATHS, SITE_URL } from "@/lib/seo";

export const dynamic = "force-dynamic";

/** Every public page in both languages, so search engines find new articles, events and roles on their own. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [courses, articles, events, jobs] = await Promise.all([
    listCourses({ publishedOnly: true }).catch(() => []),
    getArticles(),
    getEvents(),
    getOpenJobs(),
  ]);
  const paths = [
    ...PAGE_PATHS.filter((p) => !p.startsWith("/courses/")),
    ...courses.map((c) => `/courses/${c.slug}`),
    ...articles.map((a) => `/hub/${a.id}`),
    ...events.map((e) => `/events/${e.id}`),
    "/careers/apply",
    ...jobs.map((j) => `/careers/${j.id}`),
  ];
  return routing.locales.flatMap((locale) =>
    [...new Set(paths)].map((path) => ({
      url: `${SITE_URL}/${locale}${path}`,
      alternates: {
        languages: Object.fromEntries(routing.locales.map((l) => [l, `${SITE_URL}/${l}${path}`])),
      },
    })),
  );
}
