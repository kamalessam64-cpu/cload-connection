import { redirect } from "next/navigation";
import { getCurrentUser } from "./auth";
import type { User } from "./repo";

/** Coach pages: coaches and admins only. Others go to the coaching page (or sign in first). */
export async function requireCoachPage(locale: string, next: string): Promise<User> {
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/account?next=${encodeURIComponent(next)}`);
  if (user.role !== "coach" && user.role !== "admin") redirect(`/${locale}/coaching`);
  return user;
}

/** Admins see everything (null); a coach sees their own. */
export const scopeOf = (user: User) => (user.role === "admin" ? null : user.id);
