import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { arabicFont, certificateSans, displayFont, latinFont } from "@/lib/fonts";
import { AccountLink } from "@/components/AccountLink";
import { MotionProvider } from "@/components/motion/MotionProvider";
import { SmoothScroll } from "@/components/motion/SmoothScroll";
import { VisitTracker } from "@/components/VisitTracker";
import { SiteNav } from "@/components/SiteNav";
import { SiteFooter } from "@/components/SiteFooter";
import "../globals.css";

/** Phone browser colour, and "Add to Home Screen" on iPhone opens the site full screen as "Peak". */
export const viewport: Viewport = { themeColor: "#07122E", colorScheme: "dark" };
export const metadata: Metadata = {
  applicationName: "Peak Performers",
  appleWebApp: { capable: true, title: "Peak", statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const skip = (await getTranslations({ locale, namespace: "nav" }))("skipToContent");
  return (
    <html
      lang={locale}
      dir={locale === "ar" ? "rtl" : "ltr"}
      className={`${latinFont.variable} ${arabicFont.variable} ${displayFont.variable} ${certificateSans.variable}`}
    >
      <body>
        <NextIntlClientProvider>
          <MotionProvider>
          <a href="#main" className="skip-link" data-skip-link>
            {skip}
          </a>
          <SmoothScroll />
          <VisitTracker />
          <SiteNav accountSlot={<AccountLink />} />
          <div id="main" tabIndex={-1} className="outline-none">
            {children}
          </div>
          <SiteFooter />
          </MotionProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
