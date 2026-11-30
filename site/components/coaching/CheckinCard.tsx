import { MessageSquareReply } from "lucide-react";
import { MEASUREMENTS, type Checkin, type Pose } from "@/lib/checkins";
import { formatDay } from "@/lib/dates";
import { CheckinPhoto } from "./CheckinPhoto";
import { CheckinVideo } from "./CheckinVideo";

export type CardCopy = Record<"week" | "weight" | "sleep" | "energy" | "waistCm" | "hipsCm" | "chestCm" | "armCm" | "thighCm" | "reply" | "noReply" | "deletePhoto" | "deleteConfirm" | "change" | "video" | "deleteVideo" | "deleteVideoConfirm", string> & { poses: Record<Pose, string> };

/** One weekly check-in: numbers with the change from the week before, photos, notes and the coach's reply. */
export function CheckinCard({ c, prev, locale, copy, owner, children }: { c: Checkin; prev?: Checkin; locale: string; copy: CardCopy; owner?: boolean; children?: React.ReactNode }) {
  const delta = (k: "weightKg" | (typeof MEASUREMENTS)[number]) => {
    const a = c[k];
    const b = prev?.[k];
    if (a === undefined || b === undefined || a === b) return null;
    const d = Math.round((a - b) * 10) / 10;
    return (
      <span className="ms-1 text-[12px] text-ash" dir="ltr">
        ({d > 0 ? "+" : ""}
        {d})
      </span>
    );
  };
  const rows: [string, React.ReactNode][] = [];
  if (c.weightKg !== undefined) rows.push([copy.weight, <>{c.weightKg} kg{delta("weightKg")}</>]);
  for (const k of MEASUREMENTS) if (c[k] !== undefined) rows.push([copy[k], <>{c[k]} cm{delta(k)}</>]);
  if (c.sleepHours !== undefined) rows.push([copy.sleep, `${c.sleepHours} h`]);
  if (c.energy !== undefined) rows.push([copy.energy, `${c.energy} / 5`]);

  return (
    <article id={`checkin-${c.id}`} className="scroll-mt-24 border border-white/10 bg-navy-deep p-5" data-checkin={c.week}>
      <h3 className="athletic text-[22px] text-white rtl:text-[19px]">{copy.week.replace("{date}", formatDay(c.week, locale, { day: "numeric", month: "long", year: "numeric" }))}</h3>
      {rows.length > 0 && (
        <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2 text-[14px] sm:grid-cols-4">
          {rows.map(([k, v]) => (
            <div key={k}>
              <dt className="text-[12px] text-ash">{k}</dt>
              <dd className="text-white" dir="auto">
                {v}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {c.photos.length > 0 && (
        <div className="mt-4 grid max-w-[420px] grid-cols-3 gap-2">
          {c.photos.map((p) => (
            <CheckinPhoto key={p.mediaId} mediaId={p.mediaId} label={copy.poses[p.pose]} canDelete={owner} deleteLabel={copy.deletePhoto} confirmText={copy.deleteConfirm} />
          ))}
        </div>
      )}
      {c.videos.length > 0 && (
        <div className="mt-4 grid max-w-[640px] gap-3 sm:grid-cols-2" data-checkin-videos>
          {c.videos.map((v, i) => (
            <CheckinVideo key={v.mediaId} mediaId={v.mediaId} label={`${copy.video} ${i + 1}`} canDelete={owner} deleteLabel={copy.deleteVideo} confirmText={copy.deleteVideoConfirm} />
          ))}
        </div>
      )}
      {c.notes && (
        <p className="mt-4 whitespace-pre-line text-[15px] text-mist" dir="auto">
          “{c.notes}”
        </p>
      )}
      {c.reply ? (
        <div className="mt-4 flex gap-3 border-s-4 border-gold bg-gold/10 p-4" data-reply>
          <MessageSquareReply className="h-5 w-5 shrink-0 text-gold" aria-hidden="true" />
          <div>
            <p className="text-[12px] font-semibold uppercase text-gold">{copy.reply}</p>
            <p className="mt-1 whitespace-pre-line text-white" dir="auto">
              {c.reply}
            </p>
          </div>
        </div>
      ) : (
        !children && <p className="mt-4 text-[13px] text-ash">{copy.noReply}</p>
      )}
      {children}
    </article>
  );
}
