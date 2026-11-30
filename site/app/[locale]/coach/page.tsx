import { getTranslations, setRequestLocale } from "next-intl/server";
import { AlertTriangle, Apple, Dumbbell, Plus } from "lucide-react";
import { CopyLink } from "@/components/coaching/CopyLink";
import { Link } from "@/i18n/navigation";
import { requireCoachPage, scopeOf } from "@/lib/coach-guard";
import { TEMPLATES } from "@/lib/coaching";
import { unrepliedByClient } from "@/lib/checkins-repo";
import { ensureInviteCode, listClients, listPrograms } from "@/lib/coaching-repo";
import { needsAttention } from "@/lib/attention-repo";
import { formatDay } from "@/lib/dates";
import { SITE_URL } from "@/lib/seo";
import { newProgramAction, renewInviteAction } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Coach | Peak Performers", robots: { index: false } };

/** No workout logged in the last five days. */
function quiet(last?: string) {
  return !last || Date.now() - new Date(last.replace(" ", "T") + "Z").getTime() > 5 * 86400000;
}

/** The coach's home: invite link, clients at a glance, and program templates. */
export default async function CoachHome({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await requireCoachPage(locale, `/${locale}/coach`);
  const t = await getTranslations("coach");
  const lang = locale === "ar" ? "ar" : "en";
  const [code, clients, programs] = await Promise.all([ensureInviteCode(user.id), listClients(scopeOf(user)), listPrograms(scopeOf(user))]);
  const templates = programs.filter((p) => p.clientId === undefined);
  const [unreplied, attention] = await Promise.all([unrepliedByClient(scopeOf(user)), needsAttention(scopeOf(user))]);

  return (
    <main className="mx-auto max-w-[1280px] px-6 py-12 md:py-16" data-coach-home>
      <p className="eyebrow chev">{t("eyebrow")}</p>
      <h1 className="athletic mt-3 text-[48px] text-white md:text-[64px] rtl:text-[36px] rtl:md:text-[48px]">{t("title", { name: user.name.split(" ")[0] })}</h1>

      <section className="mt-10 border-t-4 border-gold bg-navy-deep p-6 md:p-8">
        <h2 className="athletic text-[28px] text-white rtl:text-[22px]">{t("inviteTitle")}</h2>
        <p className="mb-5 mt-2 text-mist">{t("inviteBody")}</p>
        <CopyLink url={`${SITE_URL}/${locale}/coaching/join/${code}`} copyLabel={t("copy")} copiedLabel={t("copied")} />
        <form action={renewInviteAction.bind(null, locale)} className="mt-3">
          <button className="text-[13px] text-ash underline-offset-4 hover:text-white hover:underline">{t("renew")}</button>
        </form>
      </section>

      <section className="mt-12" data-attention>
        <h2 className="athletic text-[30px] text-white rtl:text-[24px]">{t("attentionTitle")}</h2>
        {attention.length === 0 ? (
          <p className="mt-3 text-mist" data-all-good>
            {t("attentionNone")}
          </p>
        ) : (
          <ul className="mt-4 grid gap-2">
            {attention.slice(0, 12).map((a) => (
              <li key={a.id}>
                <Link href={a.reasons[0] === "checkin" ? `/coach/clients/${a.id}/checkins` : `/coach/clients/${a.id}`} className="flex flex-wrap items-center gap-3 border-s-4 border-gold bg-navy-deep px-4 py-3 hover:bg-white/5" data-attention-row={a.id}>
                  <span className="min-w-[160px] font-semibold text-white">{a.name}</span>
                  <span className="flex flex-wrap gap-2">
                    {a.reasons.map((r) => (
                      <span key={r} className={r === "health" ? "bg-red-500/20 px-2 py-0.5 text-[12px] font-semibold text-red-300" : "bg-white/10 px-2 py-0.5 text-[12px] font-semibold text-mist"} data-reason={r}>
                        {t(`reason.${r}`, { days: a.days ?? 0 })}
                      </span>
                    ))}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="athletic text-[36px] text-white rtl:text-[28px]">{t("clients", { n: clients.length })}</h2>
          <span className="flex flex-wrap gap-3">
            <Link href="/coach/exercises" className="btn-line !min-h-[42px] !text-[14px]">
              <Dumbbell className="h-4 w-4" aria-hidden="true" /> {t("exercises")}
            </Link>
            <Link href="/coach/foods" className="btn-line !min-h-[42px] !text-[14px]" data-my-foods>
              <Apple className="h-4 w-4" aria-hidden="true" /> {t("myFoods")}
            </Link>
          </span>
        </div>
        {clients.length === 0 ? (
          <p className="mt-6 text-mist" data-no-clients>
            {t("noClients")}
          </p>
        ) : (
          <ul className="mt-6 grid gap-3">
            {clients.map((c) => (
              <li key={c.id}>
                <Link href={`/coach/clients/${c.id}`} data-client-row={c.email} className="grid gap-2 border border-white/10 bg-navy-deep p-5 transition-colors hover:border-gold md:grid-cols-[1.3fr_1fr_1fr_auto] md:items-center">
                  <span>
                    <span className="block text-[18px] text-white">{c.name}</span>
                    <span className="text-[13px] text-ash">{c.email}{user.role === "admin" && c.coachId !== user.id ? ` · ${t("coachedBy", { coach: c.coachName })}` : ""}</span>
                  </span>
                  <span className="text-[14px] text-mist">{c.activeProgram ?? <span className="text-gold">{t("needsProgram")}</span>}</span>
                  <span className="text-[14px] text-mist">
                    {c.lastWorkout ? t("lastWorkout", { date: formatDay(c.lastWorkout.slice(0, 10), locale, { day: "numeric", month: "short" }) }) : t("noWorkouts")} · {t("thisWeek", { n: c.workouts7d })}
                  </span>
                  <span className="flex flex-wrap gap-2 text-[12px] font-bold uppercase">
                    {unreplied.get(c.id) ? <span className="bg-sky/20 px-2 py-1 text-sky" data-new-checkin>{t("newCheckin")}</span> : null}
                    {!c.intakeAt && <span className="bg-white/10 px-2 py-1 text-mist">{t("noIntake")}</span>}
                    {c.healthFlag && (
                      <span className="inline-flex items-center gap-1 bg-red-500/20 px-2 py-1 text-red-300">
                        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" /> {t("health")}
                      </span>
                    )}
                    {c.activeProgram && quiet(c.lastWorkout) && <span className="bg-gold/20 px-2 py-1 text-gold">{t("quiet")}</span>}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-14">
        <h2 className="athletic text-[36px] text-white rtl:text-[28px]">{t("templates")}</h2>
        <p className="mt-2 text-mist">{t("templatesBody")}</p>
        <form action={newProgramAction.bind(null, locale)} className="mt-6 flex flex-wrap items-center gap-3" data-new-program>
          <select name="template" className="border-2 border-white/15 bg-navy px-4 py-3 text-white" aria-label={t("startFrom")}>
            <option value="">{t("blank")}</option>
            {Object.entries(TEMPLATES).map(([id, tpl]) => (
              <option key={id} value={id}>
                {tpl.name[lang]}
              </option>
            ))}
          </select>
          <button className="btn-solid">
            <Plus className="h-5 w-5" aria-hidden="true" /> {t("newProgram")}
          </button>
        </form>
        <ul className="mt-6 grid gap-3 md:grid-cols-2">
          {templates.map((p) => (
            <li key={p.id}>
              <Link href={`/coach/programs/${p.id}`} data-program={p.id} className="block border border-white/10 bg-navy-deep p-5 hover:border-gold">
                <span className="block text-[18px] text-white">{p.name}</span>
                <span className="text-[13px] text-ash">
                  {t("daysExercises", { days: p.days.length, n: p.days.reduce((s, d) => s + d.items.length, 0) })}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
