"use client";

import { useLocale } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";

export function LocaleSwitch() {
  const locale = useLocale();
  const pathname = usePathname();
  const other = locale === "ar" ? "en" : "ar";
  return (
    <Link
      href={pathname}
      locale={other}
      className="font-semibold uppercase text-ash hover:text-white"
      aria-label={other === "ar" ? "العربية" : "English"}
    >
      {other === "ar" ? "ع" : "EN"}
    </Link>
  );
}
