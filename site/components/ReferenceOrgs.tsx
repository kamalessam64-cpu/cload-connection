import { getLocale, getTranslations } from "next-intl/server";
import { getReferences } from "@/lib/content";

export async function ReferenceOrgs() {
  const t = await getTranslations("references");
  const locale = await getLocale();
  const lang = locale === "ar" ? "ar" : "en";
  return (
    <section className="mt-16 border-t border-white/10 pt-10">
      <h2 className="text-[28px]">{t("title")}</h2>
      <p className="mt-4 max-w-[560px] text-mist">{t("intro")}</p>
      <ul className="mt-8 space-y-4">
        {(await getReferences()).map((o) => (
          <li key={o.id} data-ref={o.id}>
            <a href={o.url} target="_blank" rel="noopener noreferrer" className="text-[22px] text-white underline-offset-8 hover:text-gold hover:underline">
              {o.name[lang]}
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-8 text-[14px] text-ash">{t("note")}</p>
    </section>
  );
}
