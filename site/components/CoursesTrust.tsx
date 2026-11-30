import { getTranslations } from "next-intl/server";
import { BadgeCheck, BookOpenCheck, Library } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { getReferences } from "@/lib/content";

/** Why the courses can be trusted, stated only with what the site really does: exams, verifiable certificates, named references. */
export async function CoursesTrust({ locale }: { locale: string }) {
  const t = await getTranslations("courses.trust");
  const refs = await getReferences();
  const lang = locale === "ar" ? "ar" : "en";
  const items = [
    { icon: BookOpenCheck, title: t("examTitle"), body: t("examBody") },
    { icon: BadgeCheck, title: t("certTitle"), body: t("certBody"), link: { href: "/certificates", label: t("certLink") } },
    { icon: Library, title: t("refsTitle"), body: refs.length ? t("refsBody", { names: refs.map((r) => r.short).join(lang === "ar" ? " و" : " and ") }) : t("refsFallback"), link: { href: "/science", label: t("refsLink") } },
  ];
  return (
    <section className="border-y border-white/10 bg-navy-deep" data-courses-trust>
      <div className="mx-auto grid max-w-[1280px] gap-8 px-6 py-16 md:grid-cols-3">
        {items.map((x) => (
          <div key={x.title}>
            <x.icon className="h-8 w-8 text-gold" aria-hidden="true" />
            <h2 className="athletic mt-3 text-[24px] text-white rtl:text-[20px]">{x.title}</h2>
            <p className="mt-2 text-mist">{x.body}</p>
            {x.link && (
              <Link href={x.link.href} className="mt-2 inline-flex min-h-[44px] items-center font-semibold text-gold underline-offset-4 hover:underline">
                {x.link.label}
              </Link>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
