import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { CoachApplyForm } from "@/components/coaching/CoachApplyForm";
import { Link } from "@/i18n/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getCoachProfile } from "@/lib/coaching-repo";
import { pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "coaching" });
  return pageMetadata(locale, "/coaching/coach-apply", `${t("coachApplyTitle")} | Peak Performers`, t("coachesBody"));
}

export default async function CoachApplyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("coaching");
  const user = await getCurrentUser();
  const profile = user ? await getCoachProfile(user.id) : undefined;
  const m = (await getMessages()) as unknown as { coaching: { apply: Record<string, string> & { errors: Record<string, string> } } };

  return (
    <main className="mx-auto max-w-[860px] px-6 py-14 md:py-20">
      <p className="eyebrow chev">{t("coachesEyebrow")}</p>
      <h1 className="athletic mt-3 text-[48px] text-white md:text-[64px] rtl:text-[36px] rtl:md:text-[48px]">{t("coachApplyTitle")}</h1>
      <p className="mb-10 mt-4 text-[18px] text-mist">{t("coachesBody")}</p>
      {!user ? (
        <Link href={`/account?next=${encodeURIComponent(`/${locale}/coaching/coach-apply`)}`} className="btn-solid" data-apply-signin>
          {t("signInFirst")}
        </Link>
      ) : user.role === "coach" || user.role === "admin" ? (
        <Link href="/coach" className="btn-solid">
          {t("coachDashboard")}
        </Link>
      ) : profile?.status === "pending" ? (
        <p className="border-s-4 border-gold bg-navy-deep p-6 text-[17px] text-white" data-coach-pending>
          {t("coachPending")}
        </p>
      ) : (
        <CoachApplyForm locale={locale} copy={m.coaching.apply} />
      )}
    </main>
  );
}
