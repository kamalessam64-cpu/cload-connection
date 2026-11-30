import { notFound } from "next/navigation";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowLeft } from "lucide-react";
import { CheckinCard, type CardCopy } from "@/components/coaching/CheckinCard";
import { CheckinPhoto } from "@/components/coaching/CheckinPhoto";
import { TrendChart } from "@/components/coaching/TrendChart";
import { Link } from "@/i18n/navigation";
import { requireCoachPage } from "@/lib/coach-guard";
import { changes, MEASUREMENTS, POSES } from "@/lib/checkins";
import { listCheckins } from "@/lib/checkins-repo";
import { canCoach } from "@/lib/coaching-repo";
import { formatDay } from "@/lib/dates";
import { getUserById } from "@/lib/repo";
import { replyCheckinAction } from "../../../actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Check-ins | Peak Performers", robots: { index: false } };

/** A client's check-ins for their coach: trends, before/after photos, and a reply box on each week. */
export default async function ClientCheckinsPage({ params, searchParams }: { params: Promise<{ locale: string; id: string }>; searchParams: Promise<{ a?: string; b?: string; replied?: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const user = await requireCoachPage(locale, `/${locale}/coach/clients/${id}/checkins`);
  const clientId = Number(id);
  if (!Number.isInteger(clientId) || !(await canCoach(user, clientId))) notFound();
  const client = await getUserById(clientId);
  if (!client) notFound();
  const t = await getTranslations("coach.checkins");
  const m = (await getMessages()) as unknown as { train: { checkin: { card: CardCopy } } };
  const card = m.train.checkin.card;
  const all = await listCheckins(clientId);
  const { a, b, replied } = await searchParams;
  const withPhotos = all.filter((c) => c.photos.length > 0);
  const before = withPhotos.find((c) => c.week === a) ?? withPhotos[withPhotos.length - 1];
  const after = withPhotos.find((c) => c.week === b) ?? withPhotos[0];
  const trends = (["weightKg", ...MEASUREMENTS] as const).map((k) => ({ k, c: changes(all, k) })).filter((x) => (x.c?.points.length ?? 0) > 1);

  return (
    <main className="mx-auto max-w-[1180px] px-6 py-12" data-coach-checkins>
      <Link href={`/coach/clients/${clientId}`} className="flex w-fit items-center gap-2 text-[15px] font-semibold text-mist hover:text-white">
        <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" /> {client.name}
      </Link>
      <h1 className="athletic mt-6 text-[44px] text-white rtl:text-[34px]">{t("title", { name: client.name })}</h1>
      {all.length === 0 && <p className="mt-4 text-mist">{t("none")}</p>}

      {trends.length > 0 && (
        <section className="mt-8 grid gap-4 md:grid-cols-3">
          {trends.map(({ k, c }) => (
            <TrendChart key={k} points={c!.points} unit={k === "weightKg" ? "kg" : "cm"} label={`${card[k === "weightKg" ? "weight" : k]} (${(c!.sinceStart ?? 0) > 0 ? "+" : ""}${c!.sinceStart ?? 0})`} />
          ))}
        </section>
      )}

      {before && after && before.id !== after.id && (
        <section className="mt-10 border-t-4 border-gold bg-navy-deep p-5" data-compare>
          <h2 className="athletic text-[26px] text-white rtl:text-[22px]">{t("compare")}</h2>
          <form className="mt-3 flex flex-wrap items-center gap-2 text-[14px]">
            {(["a", "b"] as const).map((key) => (
              <select key={key} name={key} defaultValue={(key === "a" ? before : after).week} aria-label={key === "a" ? t("before") : t("after")} className="border-2 border-white/15 bg-navy px-3 py-2 text-white">
                {withPhotos.map((c) => (
                  <option key={c.week} value={c.week}>
                    {formatDay(c.week, locale, { day: "numeric", month: "short", year: "numeric" })}
                  </option>
                ))}
              </select>
            ))}
            <button className="btn-line !min-h-[40px] !text-[13px]">{t("show")}</button>
          </form>
          <div className="mt-4 grid gap-6">
            {POSES.filter((p) => before.photos.some((x) => x.pose === p) && after.photos.some((x) => x.pose === p)).map((pose) => (
              <div key={pose} className="grid max-w-[620px] grid-cols-2 gap-3" data-compare-pose={pose}>
                {[before, after].map((c) => (
                  <CheckinPhoto key={c.id} mediaId={c.photos.find((x) => x.pose === pose)!.mediaId} label={`${card.poses[pose]} · ${formatDay(c.week, locale, { day: "numeric", month: "short" })}`} />
                ))}
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="mt-10 grid gap-5">
        {all.map((c, i) => (
          <CheckinCard key={c.id} c={c} prev={all[i + 1]} locale={locale} copy={card}>
            <form action={replyCheckinAction.bind(null, locale, c.id)} className="mt-4 grid gap-2" data-reply-form>
              <label className="text-[13px] text-mist" htmlFor={`reply-${c.id}`}>
                {c.reply ? t("editReply") : t("replyLabel")}
              </label>
              <textarea id={`reply-${c.id}`} name="reply" dir="auto" rows={3} maxLength={3000} defaultValue={c.reply} placeholder={t("replyHint")} className="border-2 border-white/15 bg-navy px-3 py-2 text-white focus:border-gold focus:outline-none" />
              <div className="flex items-center gap-3">
                <button className="btn-solid !min-h-[42px] w-fit !text-[14px]" data-send-reply>
                  {c.reply ? t("updateReply") : t("sendReply")}
                </button>
                {replied === String(c.id) && (
                  <span role="status" className="text-[14px] text-emerald-400" data-reply-saved>
                    {t("replySaved")}
                  </span>
                )}
              </div>
            </form>
          </CheckinCard>
        ))}
      </section>
    </main>
  );
}
