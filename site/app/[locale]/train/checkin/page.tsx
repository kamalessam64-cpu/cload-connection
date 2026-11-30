import { redirect } from "next/navigation";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowLeft } from "lucide-react";
import { CheckinCard, type CardCopy } from "@/components/coaching/CheckinCard";
import { CheckinForm, type CheckinCopy } from "@/components/coaching/CheckinForm";
import { TrendChart } from "@/components/coaching/TrendChart";
import { Link } from "@/i18n/navigation";
import { getCurrentUser } from "@/lib/auth";
import { changes, weekOf } from "@/lib/checkins";
import { listCheckins, VIDEOS_PER_WEEK } from "@/lib/checkins-repo";
import { VideoUpload, type VideoUploadCopy } from "@/components/VideoUpload";
import { VIDEO_MAX_MB } from "@/lib/video";
import { coachOf } from "@/lib/coaching-repo";
import { formatDay, todayIn } from "@/lib/dates";

export const dynamic = "force-dynamic";
export const metadata = { title: "Check-in | Peak Performers", robots: { index: false } };

/** The client's weekly check-in, their trend, and every past check-in with the coach's reply. */
export default async function CheckinPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/account?next=${encodeURIComponent(`/${locale}/train/checkin`)}`);
  const coach = await coachOf(user.id);
  if (!coach) redirect(`/${locale}/coaching`);
  const t = await getTranslations("train.checkin");
  const m = (await getMessages()) as unknown as { train: { checkin: { form: CheckinCopy; card: CardCopy; upload: VideoUploadCopy } } };
  const week = weekOf(todayIn());
  const all = await listCheckins(user.id);
  const current = all.find((c) => c.week === week);
  const last = all.find((c) => c.week !== week);
  const weight = changes(all, "weightKg");
  const waist = changes(all, "waistCm");

  return (
    <main className="mx-auto max-w-[980px] px-4 py-10 md:px-6" data-checkin-page>
      <Link href="/train" className="flex w-fit items-center gap-2 text-[15px] font-semibold text-mist hover:text-white">
        <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" /> {t("back")}
      </Link>
      <p className="eyebrow chev mt-6">{t("eyebrow", { date: formatDay(week, locale, { day: "numeric", month: "long" }) })}</p>
      <h1 className="athletic mt-2 text-[44px] text-white rtl:text-[34px]">{t("title")}</h1>
      <p className="mt-2 max-w-[680px] text-mist">{current ? t("doneThisWeek", { coach: coach.name }) : t("intro", { coach: coach.name })}</p>

      <section className="mt-8 border-t-4 border-gold bg-navy-deep p-5 md:p-7">
        <CheckinForm initial={current} last={last} hasPhotos={current?.photos.map((p) => p.pose) ?? []} copy={m.train.checkin.form} />
      </section>

      <section className="mt-8 border border-white/10 bg-navy-deep p-5 md:p-7" data-form-check>
        <h2 className="athletic text-[24px] text-white rtl:text-[20px]">{t("videosTitle")}</h2>
        <p className="mt-1 text-[14px] text-mist">{t("videosBody", { n: VIDEOS_PER_WEEK, mb: VIDEO_MAX_MB.checkin })}</p>
        <p className="mt-1 text-[13px] text-sky">{t("videosPrivate")}</p>
        <div className="mt-4">
          {(current?.videos.length ?? 0) < VIDEOS_PER_WEEK ? (
            <VideoUpload endpoint="/api/checkins/video" maxMb={VIDEO_MAX_MB.checkin} copy={m.train.checkin.upload} />
          ) : (
            <p className="text-[14px] text-ash">{t("videosFull")}</p>
          )}
        </div>
      </section>

      {(weight?.points.length ?? 0) > 1 || (waist?.points.length ?? 0) > 1 ? (
        <section className="mt-10 grid gap-4 md:grid-cols-2">
          {weight && <TrendChart points={weight.points} unit="kg" label={t("weightTrend", { change: signed(weight.sinceStart) })} />}
          {waist && <TrendChart points={waist.points} unit="cm" label={t("waistTrend", { change: signed(waist.sinceStart) })} />}
        </section>
      ) : null}

      <section className="mt-12">
        <h2 className="athletic text-[30px] text-white rtl:text-[24px]">{t("history")}</h2>
        {all.length === 0 ? (
          <p className="mt-3 text-mist">{t("noHistory")}</p>
        ) : (
          <div className="mt-4 grid gap-4">
            {all.map((c, i) => (
              <CheckinCard key={c.id} c={c} prev={all[i + 1]} locale={locale} copy={m.train.checkin.card} owner />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

const signed = (n?: number) => (n === undefined ? "0" : `${n > 0 ? "+" : ""}${n}`);
