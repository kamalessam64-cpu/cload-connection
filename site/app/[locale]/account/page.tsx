import NextLink from "next/link";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { pageMetadata } from "@/lib/seo";
import { AuthForms } from "@/components/AuthForms";
import { Button } from "@/components/ui/button";
import { MyCourses, type MyCourseRow } from "@/components/MyCourses";
import { Link } from "@/i18n/navigation";
import { getCurrentUser } from "@/lib/auth";
import { Award, CalendarDays } from "lucide-react";
import { getEvents } from "@/lib/content";
import { formatDay } from "@/lib/dates";
import { courseProgress, failedExamCourseIds, listCertificates, listCourses, listEnrolledCourseIds, myRegistrations } from "@/lib/repo";
import { YourData } from "@/components/DeleteAccount";
import { logoutAction } from "./actions";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "account" });
  // private page: keep it out of search results
  return { ...pageMetadata(locale, "/account", `${t("title")} | Peak Performers`, t("intro")), robots: { index: false } };
}

export default async function AccountPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ next?: string; reset?: string }>;
}) {
  const { locale } = await params;
  const { next, reset } = await searchParams;
  setRequestLocale(locale);
  const lang = locale === "ar" ? "ar" : "en";
  const t = await getTranslations("account");
  const k = await getTranslations("certificate");
  const user = await getCurrentUser();

  if (!user) {
    return (
      <main className="mx-auto max-w-[1280px] px-6 py-[60px] md:py-[96px]">
        <h1 className="text-[44px] leading-[1.05] tracking-[-1.8px] md:text-heading-lg">{t("title")}</h1>
        <p className="mb-12 mt-6 max-w-[520px] text-body text-mist">{t("intro")}</p>
        <AuthForms next={next} />
      </main>
    );
  }

  const enrolledIds = new Set(await listEnrolledCourseIds(user.id));
  const all = await listCourses({ publishedOnly: true });
  const mine = all.filter((c) => c.id && (c.free || enrolledIds.has(c.id)));
  const [certificates, failedIds] = await Promise.all([listCertificates(user.id), failedExamCourseIds(user.id)]);
  const rows: MyCourseRow[] = await Promise.all(
    mine.map(async (c) => ({
      course: c,
      progress: await courseProgress(user.id, c.id!),
      failed: failedIds.includes(c.id!),
      certificate: certificates.find((k) => k.kind === "course" && k.courseId === c.id)?.code,
    })),
  );
  const [events, myEventIds] = await Promise.all([getEvents(), myRegistrations(user.id)]);
  const myEvents = events.filter((e) => myEventIds.includes(e.id));

  return (
    <main className="mx-auto max-w-[1280px] px-6 py-[60px] md:py-[96px]">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="text-[40px] leading-[1.05] tracking-[-1.6px] md:text-heading">{t("myCourses")}</h1>
          <p className="mt-4 text-mist">{t("signedInAs", { name: user.name })}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/train" className="inline-flex items-center rounded-full border border-white/30 px-5 py-2 text-[14px] font-semibold text-white hover:border-gold" data-my-training>
            {t("myTraining")}
          </Link>
          {(user.role === "coach" || user.role === "admin") && (
            <Link href="/coach" className="inline-flex items-center rounded-full border border-white/30 px-5 py-2 text-[14px] font-semibold text-white hover:border-gold" data-coach-link>
              {t("coachDashboard")}
            </Link>
          )}
          {user.role === "admin" && (
            <NextLink href="/admin" className="inline-flex items-center rounded-full border border-gold px-5 py-2 text-[14px] font-semibold text-gold hover:bg-gold hover:text-navy">
              {t("admin")}
            </NextLink>
          )}
          <form action={logoutAction}>
            <input type="hidden" name="locale" value={locale} />
            <Button type="submit" variant="outline">{t("logout")}</Button>
          </form>
        </div>
      </div>

      {reset && (
        <p role="status" className="mt-8 border-s-4 border-emerald-400 bg-emerald-400/10 p-4 text-white" data-reset-done>
          {t("resetDone")}
        </p>
      )}

      {myEvents.length > 0 && (
        <section className="mt-10" data-account-events>
          <h2 className="mb-4 text-[24px]">{t("myEvents")}</h2>
          <ul className="grid gap-3 md:grid-cols-2">
            {myEvents.map((e) => (
              <li key={e.id}>
                <Link href={`/events/${e.id}`} className="flex items-center gap-4 border border-white/10 bg-navy-deep p-4 hover:border-gold">
                  <CalendarDays className="h-6 w-6 shrink-0 text-gold" aria-hidden="true" />
                  <span>
                    <span className="block text-white">{e.title[lang]}</span>
                    <span className="text-[13px] text-ash">{formatDay(e.day ? `${e.month}-${String(e.day).padStart(2, "0")}` : e.month, locale, e.day ? undefined : { month: "long", year: "numeric" })}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <MyCourses rows={rows} lang={lang} />
      {rows.length === 0 && <p className="mt-12 text-mist">{t("none")}</p>}

      {certificates.length > 0 && (
        <section className="mt-16">
          <h2 className="mb-6 text-[28px]">{k("myCertificates")}</h2>
          <ul className="grid gap-4 md:grid-cols-2">
            {certificates.map((c) => (
              <li key={c.code} data-my-certificate={c.code}>
                <Link href={`/certificates/${c.code}`} className="flex items-center gap-4 rounded-[20px] border border-gold/50 bg-gold/10 p-5 transition hover:border-gold">
                  <Award className="h-8 w-8 shrink-0 text-gold" aria-hidden="true" />
                  <span className="flex-1">
                    <span className="block text-[18px] text-white">{c.courseTitle[lang]}</span>
                    <span className="text-[13px] text-ash">{c.code}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <Link href="/courses" className="mt-10 inline-flex min-h-[44px] items-center text-[14px] font-semibold text-gold hover:text-gold-bright">
        {t("browse")}
      </Link>

      <YourData isAdmin={user.role === "admin"} />
    </main>
  );
}
