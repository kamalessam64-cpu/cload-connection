import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getCurrentUser } from "@/lib/auth";

export async function AccountLink() {
  const t = await getTranslations("account");
  const user = await getCurrentUser();
  return (
    <Link href="/account" data-account className="font-semibold uppercase text-gold hover:text-gold-bright">
      {user ? t("nav") : t("signIn")}
    </Link>
  );
}
