import { getTranslations, setRequestLocale } from "next-intl/server";
import { ConsultBlock } from "@/components/ConsultBlock";
import { CoursesTrust } from "@/components/CoursesTrust";
import { CourseCatalog } from "@/components/CourseCatalog";
import { cardItems } from "@/lib/courseItems";
import { getPagePhoto } from "@/lib/content";
import { listCourses } from "@/lib/repo";
import { pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "courses" });
  return pageMetadata(locale, "/courses", `${t("title")} | Peak Performers`, t("intro"));
}

export default async function CoursesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("courses");
  const [list, photo] = await Promise.all([listCourses({ publishedOnly: true }), getPagePhoto("courses")]);

  return (
    <main>
      <CourseCatalog
        photo={{ src: photo.image, alt: photo.alt[locale === "ar" ? "ar" : "en"], credit: photo.credit }}
        items={cardItems(list, t, locale)}
        copy={{
          badge: t("badge"),
          title: t("title"),
          subtitle: t("intro"),
          placeholder: t("searchPlaceholder"),
          search: t("searchButton"),
          free: t("free"),
          offers: t("offers"),
          workshops: t("workshops"),
          series: t("series"),
          noResults: t("noResults"),
        }}
      />
      <CoursesTrust locale={locale} />
      <ConsultBlock />
    </main>
  );
}
