import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export default async function NotFound() {
  const t = await getTranslations("notFound");
  return (
    <main className="mx-auto max-w-[1280px] px-6 py-32">
      <h1 className="text-heading">{t("title")}</h1>
      <Link href="/" className="mt-8 inline-block text-gold">{t("back")}</Link>
    </main>
  );
}
