import { getTranslations } from "next-intl/server";

export async function AboutSection() {
  const t = await getTranslations("about");
  return (
    <section className="mx-auto max-w-[1280px] px-6 py-[60px] md:py-[100px]">
      <div className="grid gap-12 md:grid-cols-[1.3fr_1fr] md:gap-20">
        <div>
          <h2 className="text-[38px] leading-[1.1] tracking-[-1.4px] md:text-heading">{t("title")}</h2>
          <p className="mt-8 max-w-[600px] text-[20px] leading-relaxed text-mist md:text-[22px]">{t("body")}</p>
        </div>
        <ul className="self-end">
          {(["a", "b", "c"] as const).map((k) => (
            <li key={k} className="border-t border-gold/40 py-5 text-[22px] leading-snug text-white last:border-b">
              {t(`principles.${k}`)}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
