"use client";

import { useRef, useState } from "react";
import { useFocusFirstError } from "@/lib/use-focus-first-error";
import { shrinkFormImages } from "@/lib/shrink-image";
import { useRouter } from "next/navigation";
import { Camera, Lock } from "lucide-react";
import { MEASUREMENTS, POSES, type CheckinData, type Pose } from "@/lib/checkins";
import { cn } from "@/lib/utils";

export type CheckinCopy = Record<
  | "weight" | "measurements" | "measurementsHint" | "waistCm" | "hipsCm" | "chestCm" | "armCm" | "thighCm"
  | "sleep" | "sleepHint" | "energy" | "energyLow" | "energyHigh" | "notes" | "notesHint"
  | "photos" | "photosHint" | "privacy" | "choose" | "replace" | "send" | "update" | "sending" | "sent" | "fix" | "lastTime",
  string
> & { poses: Record<Pose, string>; errors: Record<string, string> };

const field = "w-full border-2 border-white/15 bg-navy px-3 py-2.5 text-white focus:border-gold focus:outline-none aria-[invalid=true]:border-red-400";

/** This week's check-in. Sending again in the same week updates it. Photos go straight to private storage. */
export function CheckinForm({ initial, last, hasPhotos, copy }: { initial?: CheckinData; last?: CheckinData; hasPhotos: Pose[]; copy: CheckinCopy }) {
  const router = useRouter();
  const [previews, setPreviews] = useState<Partial<Record<Pose, string>>>({});
  const [errors, setErrors] = useState<string[]>([]);
  const formRef = useRef<HTMLFormElement>(null);
  useFocusFirstError(formRef, errors.length ? errors : null);
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);
  const bad = (k: string) => errors.includes(k);
  const v = (k: keyof CheckinData) => (initial?.[k] === undefined ? "" : String(initial[k]));
  const hint = (k: keyof CheckinData) => (last?.[k] !== undefined ? `${copy.lastTime}: ${last[k]}` : undefined);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setPending(true);
    setSent(false);
    try {
      const res = await fetch("/api/checkins", { method: "POST", body: await shrinkFormImages(new FormData(form)) });
      const j = (await res.json()) as { ok: boolean; errors?: string[] };
      setErrors(j.ok ? [] : (j.errors ?? ["fix"]));
      if (j.ok) {
        setSent(true);
        setPreviews({});
        // the photos are saved; clear the file pickers so they are not sent twice
        form.querySelectorAll<HTMLInputElement>("input[type=file]").forEach((i) => (i.value = ""));
        router.refresh();
      }
    } catch {
      setErrors(["network"]);
    } finally {
      setPending(false);
    }
  }

  const num = (k: keyof CheckinData, label: string, step = "0.1") => (
    <label className="grid gap-1.5 text-[14px] text-mist">
      {label}
      <input name={k} type="number" step={step} inputMode="decimal" defaultValue={v(k)} placeholder={hint(k)} aria-invalid={bad(k)} className={field} data-field={k} />
      {bad(k) && <span className="text-[13px] text-red-300">{copy.errors[k] ?? copy.fix}</span>}
    </label>
  );

  return (
    <form ref={formRef} onSubmit={submit} className="grid gap-8" data-checkin-form>
      <div className="grid gap-4 sm:grid-cols-3">
        {num("weightKg", copy.weight)}
        {num("sleepHours", copy.sleep, "0.5")}
        <fieldset className="grid gap-1.5">
          <legend className="mb-1.5 text-[14px] text-mist">{copy.energy}</legend>
          <div className="flex items-center gap-1.5">
            <span className="text-[12px] text-ash">{copy.energyLow}</span>
            {[1, 2, 3, 4, 5].map((n) => (
              <label key={n} className="cursor-pointer">
                <input type="radio" name="energy" value={n} defaultChecked={initial?.energy === n} className="peer sr-only" data-energy={n} />
                <span className="flex h-10 w-10 items-center justify-center border-2 border-white/15 text-white peer-checked:border-gold peer-checked:bg-gold peer-checked:text-navy peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-gold">{n}</span>
              </label>
            ))}
            <span className="text-[12px] text-ash">{copy.energyHigh}</span>
          </div>
        </fieldset>
      </div>
      <p className="-mt-5 text-[12px] text-ash">{copy.sleepHint}</p>

      <fieldset>
        <legend className="athletic text-[22px] text-white rtl:text-[19px]">{copy.measurements}</legend>
        <p className="mb-3 mt-1 text-[13px] text-ash">{copy.measurementsHint}</p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">{MEASUREMENTS.map((k) => <div key={k}>{num(k, copy[k])}</div>)}</div>
      </fieldset>

      <fieldset>
        <legend className="athletic text-[22px] text-white rtl:text-[19px]">{copy.photos}</legend>
        <p className="mt-1 flex items-start gap-2 text-[13px] text-sky">
          <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> {copy.privacy}
        </p>
        <p className="mb-3 mt-1 text-[13px] text-ash">{copy.photosHint}</p>
        <div className="grid grid-cols-3 gap-3">
          {POSES.map((pose) => (
            <label key={pose} className={cn("relative flex aspect-[3/4] cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden border-2 border-dashed text-center text-[13px]", previews[pose] ? "border-gold" : "border-white/20 hover:border-white/50")}>
              {previews[pose] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={previews[pose]} alt={copy.poses[pose]} className="absolute inset-0 h-full w-full object-cover" />
              ) : (
                <>
                  <Camera className="h-6 w-6 text-ash" aria-hidden="true" />
                  <span className="text-white">{copy.poses[pose]}</span>
                  <span className="text-ash">{hasPhotos.includes(pose) ? copy.replace : copy.choose}</span>
                </>
              )}
              <input
                type="file"
                name={`photo_${pose}`}
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                data-photo={pose}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  setPreviews((p) => ({ ...p, [pose]: f ? URL.createObjectURL(f) : undefined }));
                }}
              />
            </label>
          ))}
        </div>
        {bad("photo") && <p className="mt-2 text-[13px] text-red-300">{copy.errors.photo}</p>}
      </fieldset>

      <label className="grid gap-1.5 text-[14px] text-mist">
        {copy.notes}
        <textarea name="notes" dir="auto" rows={4} maxLength={1500} defaultValue={initial?.notes} placeholder={copy.notesHint} className={field} data-field="notes" />
      </label>

      {errors.length > 0 && (
        <p role="alert" className="border-s-4 border-red-400 bg-red-500/10 p-3 text-red-200" data-checkin-error>
          {errors.map((e) => copy.errors[e]).filter(Boolean)[0] ?? copy.fix}
        </p>
      )}
      <div className="flex items-center gap-4">
        <button className="btn-solid w-fit disabled:opacity-60" disabled={pending} data-send-checkin>
          {pending ? copy.sending : initial ? copy.update : copy.send}
        </button>
        {sent && (
          <span role="status" className="text-emerald-400" data-checkin-sent>
            {copy.sent}
          </span>
        )}
      </div>
    </form>
  );
}
