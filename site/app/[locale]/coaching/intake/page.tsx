import { redirect } from "next/navigation";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { IntakeForm, type IntakeCopy } from "@/components/coaching/IntakeForm";
import { Link } from "@/i18n/navigation";
import { getCurrentUser } from "@/lib/auth";
import { GOALS, HEALTH_QUESTIONS, KIT, LEVELS } from "@/lib/coaching";
import { coachOf, getIntake } from "@/lib/coaching-repo";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false } };

export default async function IntakePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/account?next=${encodeURIComponent(`/${locale}/coaching/intake`)}`);
  const t = await getTranslations("coaching");
  const [coach, intake] = await Promise.all([coachOf(user.id), getIntake(user.id)]);
  const m = (await getMessages()) as unknown as { coaching: { intake: IntakeCopy } };

  return (
    <main className="mx-auto max-w-[960px] px-6 py-14 md:py-20">
      <p className="eyebrow chev">{t("eyebrow")}</p>
      <h1 className="athletic mt-3 text-[48px] text-white md:text-[64px] rtl:text-[36px] rtl:md:text-[48px]">{t("intakeTitle")}</h1>
      {coach ? (
        <>
          <p className="mb-10 mt-4 max-w-[680px] text-[18px] text-mist">{t("intakeIntro", { coach: coach.name })}</p>
          <IntakeForm locale={locale} copy={m.coaching.intake} initial={intake?.data} goals={GOALS} levels={LEVELS} kit={KIT} health={HEALTH_QUESTIONS} />
        </>
      ) : (
        <div className="mt-8" data-no-coach>
          <p className="text-[18px] text-mist">{t("noCoach")}</p>
          <Link href="/coaching" className="btn-solid mt-6">
            {t("start")}
          </Link>
        </div>
      )}
    </main>
  );
}
