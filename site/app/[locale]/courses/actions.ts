"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { getCourseById, isEnrolled, requestSeat, type SeatStatus } from "@/lib/repo";

export type SeatResult = { status?: SeatStatus | "enrolled"; error?: "signin" | "notfound" };

/** A signed-in student asks for a seat in a paid course. The admin approves it in /admin/requests. */
export async function requestSeatAction(courseId: number, locale: string, slug: string, _prev: SeatResult, form: FormData): Promise<SeatResult> {
  const user = await getCurrentUser();
  if (!user) return { error: "signin" };
  const course = await getCourseById(courseId);
  if (!course || !course.published) return { error: "notfound" };
  if (course.free || (await isEnrolled(user.id, course.id))) return { status: "enrolled" };
  const r = await requestSeat(user.id, course.id, String(form.get("note") ?? "").trim());
  revalidatePath(`/${locale}/courses/${slug}`);
  return { status: r.status };
}
