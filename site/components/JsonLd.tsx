import { jsonLd } from "@/lib/structured-data";

/** Structured data for search engines. Renders nothing visible. */
export function JsonLd({ data }: { data: Record<string, unknown> | Record<string, unknown>[] | null | undefined }) {
  if (!data || (Array.isArray(data) && data.length === 0)) return null;
  return <script type="application/ld+json" data-jsonld dangerouslySetInnerHTML={{ __html: jsonLd(data) }} />;
}
