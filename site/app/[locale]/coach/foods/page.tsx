import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowLeft, Trash2 } from "lucide-react";
import { CustomFoodForm, type FoodFormCopy } from "@/components/coaching/CustomFoodForm";
import { Link } from "@/i18n/navigation";
import { requireCoachPage, scopeOf } from "@/lib/coach-guard";
import { foodCount } from "@/lib/foods";
import { listCustomFoods } from "@/lib/nutrition-repo";
import { deleteFoodAction } from "../actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Foods | Peak Performers", robots: { index: false } };

/** The coach's own foods: local dishes and brands that the USDA list does not have. */
export default async function FoodsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await requireCoachPage(locale, `/${locale}/coach/foods`);
  const t = await getTranslations("coach.foods");
  const m = (await getMessages()) as unknown as { coach: { foods: { form: FoodFormCopy } } };
  const foods = await listCustomFoods(scopeOf(user));

  return (
    <main className="mx-auto max-w-[1180px] px-6 py-12" data-foods-page>
      <Link href="/coach" className="flex w-fit items-center gap-2 text-[15px] font-semibold text-mist hover:text-white">
        <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" /> {t("back")}
      </Link>
      <h1 className="athletic mt-6 text-[48px] text-white rtl:text-[36px]">{t("title")}</h1>
      <p className="mt-2 max-w-[760px] text-mist">{t("intro", { n: foodCount() })}</p>

      <div className="mt-10 grid gap-10 lg:grid-cols-[1.2fr_1fr]">
        <section>
          <h2 className="athletic text-[28px] text-white rtl:text-[22px]">{t("yours", { n: foods.length })}</h2>
          {foods.length === 0 ? (
            <p className="mt-3 text-mist">{t("none")}</p>
          ) : (
            <ul className="mt-4 grid gap-2" data-food-list>
              {foods.map((f) => (
                <li key={f.id} className="flex items-center gap-3 border border-white/10 bg-navy-deep p-4" data-custom-food-row={f.name}>
                  <span className="flex-1">
                    <span className="block text-white">
                      {f.name} {f.nameAr && <span className="text-mist">· {f.nameAr}</span>}
                    </span>
                    <span className="text-[12px] text-ash" dir="ltr">
                      100 g: {f.kcal} kcal · P {f.protein} · C {f.carbs} · F {f.fat}
                      {f.portions[0] ? ` · ${f.portions[0].label} = ${f.portions[0].grams} g` : ""}
                    </span>
                  </span>
                  <form action={deleteFoodAction.bind(null, locale, f.id)}>
                    <button aria-label={t("delete")} className="p-2 text-ash hover:text-red-300">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-6 text-[12px] text-ash">{t("credit")}</p>
        </section>
        <aside className="h-fit border-t-4 border-gold bg-navy-deep p-6">
          <CustomFoodForm locale={locale} copy={m.coach.foods.form} />
        </aside>
      </div>
    </main>
  );
}
