"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { getEvent, isPastEvent } from "@/lib/content";
import { cancelRegistration, registerForEvent } from "@/lib/repo";

export type RegisterState = { status?: "registered" | "already" | "full" | "signin" | "closed" | "cancelled" };

/** On-site registration: only for events with no outside link that have not happened yet. */
export async function registerEventAction(eventId: string, locale: string, _prev: RegisterState, _form: FormData): Promise<RegisterState> {
  const user = await getCurrentUser();
  if (!user) return { status: "signin" };
  const event = await getEvent(eventId);
  if (!event || event.link || isPastEvent(event)) return { status: "closed" };
  const status = await registerForEvent(user.id, event.id, event.seats ?? null);
  revalidatePath(`/${locale}/events`);
  revalidatePath(`/${locale}/events/${eventId}`);
  return { status };
}

export async function cancelEventAction(eventId: string, locale: string, _prev: RegisterState, _form: FormData): Promise<RegisterState> {
  const user = await getCurrentUser();
  if (!user) return { status: "signin" };
  await cancelRegistration(user.id, eventId);
  revalidatePath(`/${locale}/events`);
  revalidatePath(`/${locale}/events/${eventId}`);
  return { status: "cancelled" };
}
