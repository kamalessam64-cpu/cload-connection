import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { getItems } from "@/lib/content";
import { Link } from "@/i18n/navigation";

/** The footer. Its contact and social links are edited in Admin > Site content > Contact and social links. */
export async function SiteFooter() {
  const t = await getTranslations("footer");
  const links = (await getItems("links")).filter((l) => typeof l.url === "string" && l.url);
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
      <nav className="flex flex-wrap gap-5" aria-label="Social">
        {links.map((l) => (
          <a key={l.id} href={String(l.url)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center hover:text-white" data-footer-link={String(l.platform)}>
            {l.platform === "instagram" ? `${t("instagram")} ${String(l.label)}` : String(l.label)}
          </a>
        ))}
      </nav>
      <span className="text-gold">{t("line")}</span>
    </footer>
  );
}
