import { getRequestConfig } from "next-intl/server";
import { hasLocale } from "next-intl";
import { routing } from "./routing";

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;
  const base = (await import(`../messages/${locale}.json`)).default;
  try {
    const { listSiteText } = await import("@/lib/repo");
    const { applyOverrides } = await import("@/lib/site-text");
    return { locale, messages: applyOverrides(base, await listSiteText(locale)) };
  } catch {
    // the site still works from the message files if the database is unavailable
    return { locale, messages: base };
  }
});
