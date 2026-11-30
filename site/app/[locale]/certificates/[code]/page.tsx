import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { BadgeCheck } from "lucide-react";
import { CertificateArt } from "@/components/certificate/CertificateArt";
import { PrintButton } from "@/components/PrintButton";
import { CERT_COPY } from "@/lib/certificate";
import { getCertificateByCode } from "@/lib/repo";
import { SITE_URL } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string; code: string }> }) {
  const { locale, code } = await params;
  const cert = await getCertificateByCode(code);
  const t = await getTranslations({ locale, namespace: "certificate" });
  if (!cert) return { title: t("verifyTitle"), robots: { index: false } };
  return { title: `Certificate of Completion: ${cert.studentName} | Peak Performers`, description: cert.courseTitle.en, robots: { index: false } };
}

/** Certificates are always issued in English. Only the page around them follows the site language. */
export default async function CertificatePage({ params }: { params: Promise<{ locale: string; code: string }> }) {
  const { locale, code } = await params;
  setRequestLocale(locale);
  const cert = await getCertificateByCode(code);
  if (!cert) notFound();
  const t = await getTranslations("certificate");
  const issuedOn = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(cert.issuedAt.replace(" ", "T") + "Z"));
  const url = `${SITE_URL}/en/certificates/${cert.code}`;

  return (
    <main className="mx-auto max-w-[1180px] px-4 py-[40px] md:px-6 md:py-[60px]">
      <p className="no-print mb-6 flex items-center gap-2 text-[15px] text-sky" data-verified>
        <BadgeCheck className="h-5 w-5" aria-hidden="true" />
        {t("verified")}
      </p>

      <div className="animate-[fadeIn_0.8s_ease-out]">
        <CertificateArt studentName={cert.studentName} courseTitle={cert.courseTitle.en} issuedOn={issuedOn} code={cert.code} verifyUrl={url} completedLine={cert.kind === "article" ? CERT_COPY.passedArticle : CERT_COPY.completed} />
      </div>

      <div className="no-print mt-8 flex flex-wrap items-center gap-6">
        <PrintButton label={t("print")} />
        <p className="text-[14px] text-ash">
          {t("share")} <span className="break-all text-white" dir="ltr">{url}</span>
        </p>
      </div>
    </main>
  );
}
