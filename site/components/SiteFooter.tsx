import Image from "next/image";
import { useTranslations } from "next-intl";
import { INSTAGRAM_URL } from "@/content/branches";
import { Link } from "@/i18n/navigation";

export function SiteFooter() {
  const t = useTranslations("footer");
  return (
    <footer data-site-footer className="mx-auto mt-[40px] flex max-w-[1280px] flex-wrap items-center justify-between gap-6 border-t border-white/10 px-6 py-12 text-[14px] text-ash">
      <Image src="/brand/logo-mark.png" alt="" width={914} height={381} className="h-12 w-auto opacity-90" />
      <span>{t("designedFor")}</span>
      <nav className="flex gap-5" aria-label={t("careers")}>
        <Link href="/careers" className="inline-flex min-h-[44px] items-center hover:text-white" data-footer-careers>
          {t("careers")}
        </Link>
        <Link href="/privacy" className="inline-flex min-h-[44px] items-center hover:text-white" data-footer-privacy>
          {t("privacy")}
        </Link>
      </nav>
      <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center hover:text-white">
        {t("instagram")} @peakperformers.co
      </a>
      <span className="text-gold">{t("line")}</span>
    </footer>
  );
}
