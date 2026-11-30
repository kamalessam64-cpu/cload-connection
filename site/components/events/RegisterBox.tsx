"use client";

import { useActionState } from "react";
import { CheckCircle2 } from "lucide-react";
import { cancelEventAction, registerEventAction, type RegisterState } from "@/app/[locale]/events/actions";
import { Link } from "@/i18n/navigation";

export type RegisterCopy = {
  register: string;
  registering: string;
  youAreIn: string;
  cancel: string;
  full: string;
  signIn: string;
  closed: string;
  cancelled: string;
};

/** Register or cancel a seat for an on-site event. Messages say plainly what happened. */
export function RegisterBox({ eventId, locale, registered, full, signedIn, copy }: { eventId: string; locale: string; registered: boolean; full: boolean; signedIn: boolean; copy: RegisterCopy }) {
  const [reg, regAction, regPending] = useActionState<RegisterState, FormData>(registerEventAction.bind(null, eventId, locale), {});
  const [can, canAction, canPending] = useActionState<RegisterState, FormData>(cancelEventAction.bind(null, eventId, locale), {});

  const isIn = can.status === "cancelled" ? false : registered || reg.status === "registered" || reg.status === "already";

  if (!signedIn) {
    return (
      <Link href={`/account?next=${encodeURIComponent(`/${locale}/events/${eventId}`)}`} className="btn-solid w-full" data-register-signin>
        {copy.signIn}
      </Link>
    );
  }

  if (isIn) {
    return (
      <div className="grid gap-3" data-register-done>
        <p className="flex items-center gap-2 text-[17px] font-semibold text-emerald-400">
          <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
          {copy.youAreIn}
        </p>
        <form action={canAction}>
          <button type="submit" disabled={canPending} className="text-[14px] text-ash underline-offset-4 hover:text-red-300 hover:underline" data-register-cancel>
            {copy.cancel}
          </button>
        </form>
      </div>
    );
  }

  const message =
    reg.status === "full" ? copy.full : reg.status === "closed" ? copy.closed : can.status === "cancelled" ? copy.cancelled : null;

  return (
    <div className="grid gap-3">
      {full || reg.status === "full" ? (
        <p className="font-semibold text-red-300" data-register-full>
          {copy.full}
        </p>
      ) : (
        <form action={regAction}>
          <button type="submit" disabled={regPending} className="btn-solid w-full disabled:opacity-60" data-register>
            {regPending ? copy.registering : copy.register}
          </button>
        </form>
      )}
      {message && reg.status !== "full" && (
        <p role="status" className="text-[14px] text-mist">
          {message}
        </p>
      )}
    </div>
  );
}
