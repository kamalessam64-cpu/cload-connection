import { redirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { getCurrentUser } from "@/lib/auth";
import { coachOf } from "@/lib/coaching-repo";

export const dynamic = "force-dynamic";

/** After signing in from "Start coaching": continue to the intake if already linked, otherwise back to confirm. */
export default async function StartPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await getCurrentUser();
  if (user && (await coachOf(user.id))) redirect(`/${locale}/coaching/intake`);
  redirect(`/${locale}/coaching`);
}
