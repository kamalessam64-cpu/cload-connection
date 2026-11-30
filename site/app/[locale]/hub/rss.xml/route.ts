import { getTranslations } from "next-intl/server";
import { getArticles } from "@/lib/content";
import { SITE_URL } from "@/lib/seo";

export const dynamic = "force-dynamic";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** The knowledge hub as an RSS feed, so readers and apps can follow new articles. */
export async function GET(_req: Request, ctx: { params: Promise<{ locale: string }> }) {
  const { locale } = await ctx.params;
  const lang = locale === "ar" ? "ar" : "en";
  const t = await getTranslations({ locale: lang, namespace: "hub" });
  const base = SITE_URL.replace(/\/$/, "");
  const items = (await getArticles()).slice(0, 50);
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">
<channel>
<title>${esc(`${t("title")} | Peak Performers`)}</title>
<link>${base}/${lang}/hub</link>
<description>${esc(t("intro"))}</description>
<language>${lang}</language>
<atom:link href="${base}/${lang}/hub/rss.xml" rel="self" type="application/rss+xml" />
${items
  .map((a) => {
    const url = `${base}/${lang}/hub/${encodeURIComponent(a.id)}`;
    const date = /^\d{4}-\d{2}-\d{2}$/.test(a.date) ? new Date(`${a.date}T08:00:00Z`).toUTCString() : "";
    return `<item>
<title>${esc(a.title[lang])}</title>
<link>${url}</link>
<guid isPermaLink="true">${url}</guid>
<description>${esc(a.summary[lang])}</description>
${date ? `<pubDate>${date}</pubDate>` : ""}
${a.author ? `<dc:creator>${esc(a.author)}</dc:creator>` : ""}
</item>`;
  })
  .join("\n")}
</channel>
</rss>`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8", "Cache-Control": "public, max-age=900" } });
}
