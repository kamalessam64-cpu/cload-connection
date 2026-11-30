import { Marked } from "marked";
import sanitizeHtml from "sanitize-html";

/** A heading id that works for English and Arabic text. */
export function headingId(text: string): string {
  const id = text
    .toLowerCase()
    .replace(/<[^>]+>/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return id || "section";
}

const escapeAttr = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

// headings get ids (for the "In this article" list); images with a title become a figure with a caption
const marked = new Marked({
  gfm: true,
  breaks: false,
  renderer: {
    heading({ tokens, depth }) {
      const text = this.parser.parseInline(tokens);
      return `<h${depth} id="${headingId(text)}">${text}</h${depth}>\n`;
    },
    image({ href, title, text }) {
      const img = `<img src="${escapeAttr(href)}" alt="${escapeAttr(text)}" loading="lazy" />`;
      return title ? `<figure>${img}<figcaption>${title}</figcaption></figure>` : img;
    },
  },
});

/**
 * Article bodies are written by the admin, but are still sanitized before they reach a student's browser.
 * With a locale, site links like /contact become /en/contact and open in the same tab.
 */
export function renderMarkdown(md: string, locale?: string): string {
  const html = marked.parse(md ?? "", { async: false }) as string;
  return sanitizeHtml(html, {
    allowedTags: ["h1", "h2", "h3", "h4", "p", "ul", "ol", "li", "strong", "em", "a", "code", "pre", "blockquote", "hr", "br", "img", "figure", "figcaption", "table", "thead", "tbody", "tr", "th", "td"],
    allowedAttributes: { a: ["href", "title", "target", "rel"], img: ["src", "alt", "title", "loading"], h1: ["id"], h2: ["id"], h3: ["id"], h4: ["id"] },
    allowedSchemes: ["http", "https", "mailto"],
    transformTags: {
      a: (tag, attribs) => {
        const href = attribs.href ?? "";
        if (href.startsWith("/") && !href.startsWith("//")) {
          const local = locale && !/^\/(en|ar)(\/|$)/.test(href) ? `/${locale}${href}` : href;
          return { tagName: "a", attribs: { ...attribs, href: local } };
        }
        return { tagName: "a", attribs: { ...attribs, target: "_blank", rel: "noopener noreferrer" } };
      },
    },
  });
}

/** The article's ## and ### headings, for a contents list. */
export function outline(md: string): { id: string; text: string }[] {
  return [...(md ?? "").matchAll(/^#{2,3}\s+(.+)$/gm)].map((m) => {
    const text = m[1].replace(/\*\*|__|`/g, "").trim();
    return { id: headingId(text), text };
  });
}

/** Rough reading time: about 200 words a minute, never less than one. */
export function readingMinutes(md: string): number {
  const words = (md ?? "").replace(/[#>*|`-]/g, " ").split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}
