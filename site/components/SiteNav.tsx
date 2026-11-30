import { getLocale, getTranslations } from "next-intl/server";
import { getArticles, getBranches } from "@/lib/content";
import { LocaleSwitch } from "./LocaleSwitch";
import { MegaHeader, type MegaGroup } from "./nav/MegaHeader";

/** Builds the header menus from live content, so new branches and articles appear without code changes. */
export async function SiteNav({ accountSlot }: { accountSlot?: React.ReactNode }) {
  const t = await getTranslations("nav");
  const lang = (await getLocale()) === "ar" ? "ar" : "en";
  const [branches, articles] = await Promise.all([getBranches(), getArticles()]);
  const latest = articles.find((a) => a.image) ?? articles[0];

  // each branch is its own menu item; education keeps its menu of courses, articles and exams
  const education: MegaGroup = {
    id: "education",
    label: t("education"),
    href: "/courses",
    title: t("educationTitle"),
    blurb: t("educationBlurb"),
    links: [
      { href: "/courses", label: t("courses"), description: t("coursesDesc") },
      { href: "/hub", label: t("hub"), description: t("hubDesc") },
      { href: "/certificates", label: t("certificates"), description: t("certificatesDesc") },
      { href: "/science", label: t("science"), description: t("scienceDesc") },
      { href: "/branches/academy", label: t("aboutEducation"), description: t("aboutEducationDesc") },
    ],
    feature: latest ? { href: `/hub/${latest.id}`, image: latest.image || "/photos/series.webp", label: t("latest"), title: latest.title[lang] } : undefined,
  };
  const groups: MegaGroup[] = [
    ...branches.map((b): MegaGroup =>
      b.slug === "academy"
        ? { ...education, label: b.title[lang], title: b.title[lang] }
        : { id: b.slug, label: b.title[lang], href: b.slug === "coaching" ? "/coaching" : `/branches/${b.slug}` },
    ),
    ...(branches.some((b) => b.slug === "academy") ? [] : [education]),
    { id: "events", label: t("events"), href: "/events" },
  ];

  return (
    <MegaHeader
      groups={groups}
      utility={[
        { href: "/careers", label: t("careers") },
        { href: "/certificates", label: t("verify") },
        { href: "/contact", label: t("contact") },
      ]}
      accountSlot={accountSlot}
      localeSwitch={<LocaleSwitch />}
      copy={{
        menu: t("menu"),
        close: t("close"),
        search: t("search"),
        searchPlaceholder: t("searchPlaceholder"),
        searchGo: t("searchGo"),
        join: t("join"),
        mainNav: t("mainNav"),
        utilityNav: t("utilityNav"),
        seeAll: t("seeAll"),
      }}
    />
  );
}
