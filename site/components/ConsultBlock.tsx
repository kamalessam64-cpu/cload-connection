import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export async function ConsultBlock({ branch = "academy" }: { branch?: string }) {
  const t = await getTranslations("consult");
  return (
    <section className="mx-auto max-w-[1280px] px-6 py-[60px] md:py-[80px]">
      <div className="grid items-center gap-8 rounded-[24px] bg-navy-deep px-8 py-12 md:grid-cols-[1.4fr_1fr] md:px-14 md:py-16">
        <div>
          <h2 className="text-[32px] leading-[1.1] tracking-[-1px] md:text-[44px]">{t("title")}</h2>
          <p className="mt-5 max-w-[520px] text-body text-mist">{t("body")}</p>
        </div>
        <div className="md:justify-self-end">
          <Link href={`/contact?branch=${branch}`} className="btn-line" data-consult>
            {t("cta")}
          </Link>
        </div>
      </div>
    </section>
  );
}
