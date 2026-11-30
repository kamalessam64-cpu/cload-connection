import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, SESSION_SECONDS, signSession, verifySession } from "./auth-core";
import { getUserById, type User } from "./repo";

export async function getCurrentUser(): Promise<User | null> {
  const store = await cookies();
  const session = await verifySession(store.get(SESSION_COOKIE)?.value);
  if (!session) return null;
  const user = await getUserById(session.uid);
  // a password change raises the version and ends sessions signed before it
  return user && user.sessionVersion === session.v ? user : null;
}

export async function startSession(userId: number): Promise<void> {
  const store = await cookies();
  const version = (await getUserById(userId))?.sessionVersion ?? 0;
  store.set(SESSION_COOKIE, await signSession(userId, SESSION_SECONDS, version), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_SECONDS,
  });
}

export async function endSession(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
}

export async function requireAdmin(): Promise<User> {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") redirect("/admin/login");
  return user;
}
