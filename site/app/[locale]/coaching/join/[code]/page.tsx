import { getTranslations, setRequestLocale } from "next-intl/server";
import { UserCheck } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { getCurrentUser } from "@/lib/auth";
import { coachByInvite } from "@/lib/coaching-repo";
import { joinCoachAction } from "../../actions";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false } };

/** A coach's private invite link: the visitor confirms before joining that coach. */
export default async function JoinPage({ params }: { params: Promise<{ locale: string; code: string }> }) {
  const { locale, code } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("coaching");
  const [coach, user] = await Promise.all([coachByInvite(code), getCurrentUser()]);

  return (
    <main className="mx-auto max-w-[680px] px-6 py-20">
      {!coach ? (
        <div data-invite-invalid>
          <h1 className="athletic text-[44px] text-white rtl:text-[34px]">{t("join.invalidTitle")}</h1>
          <p className="mt-4 text-mist">{t("join.invalidBody")}</p>
          <Link href="/coaching" className="btn-solid mt-8">
            {t("eyebrow")}
          </Link>
        </div>
      ) : (
        <div className="border-t-4 border-gold bg-navy-deep p-8" data-invite>
          <UserCheck className="h-10 w-10 text-gold" aria-hidden="true" />
          <p className="eyebrow chev mt-6">{t("join.eyebrow")}</p>
          <h1 className="athletic mt-3 text-[44px] text-white rtl:text-[34px]">{t("join.title", { coach: coach.name })}</h1>
          <p className="mt-4 text-[17px] text-mist">{t("join.body")}</p>
          {user ? (
            <form action={joinCoachAction.bind(null, locale, code)} className="mt-8">
              <button type="submit" className="btn-solid" data-join-coach>
                {t("join.confirm", { coach: coach.name })}
              </button>
            </form>
          ) : (
            <Link href={`/account?next=${encodeURIComponent(`/${locale}/coaching/join/${code}`)}`} className="btn-solid mt-8" data-join-signin>
              {t("join.signIn")}
            </Link>
          )}
        </div>
      )}
    </main>
  );
}
