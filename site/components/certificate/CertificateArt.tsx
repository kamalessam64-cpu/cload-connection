import Image from "next/image";
import QRCode from "qrcode";
import { CERT_COPY, SIGNER } from "@/lib/certificate";
import { certificateSerif, signatureFont } from "@/lib/fonts";

/** The training-adaptation curve: stress, fatigue, recovery and the climb above baseline. */
function AdaptationBand({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 1000 120" className={className} aria-hidden="true" preserveAspectRatio="none">
      <path d="M0 70 H1000" stroke="#8593AB" strokeWidth="0.8" strokeDasharray="4 8" opacity="0.4" />
      <path d="M0 70 C 120 70, 150 108, 230 108 C 320 108, 340 40, 430 34 C 520 28, 560 62, 640 66 C 700 70, 730 22, 820 16 C 900 10, 940 14, 1000 10" fill="none" stroke="url(#foil)" strokeWidth="2" opacity="0.7" />
    </svg>
  );
}

/** Gold stopwatch medal with the Peak mark: sport timing meets the seal of a certificate. */
function Seal() {
  return (
    <svg viewBox="0 0 160 184" className="h-[132px] w-[115px] drop-shadow-[0_8px_18px_rgba(0,0,0,0.45)]" aria-hidden="true">
      <defs>
        <path id="sealText" d="M80,104 m-56,0 a56,56 0 1,1 112,0 a56,56 0 1,1 -112,0" />
      </defs>
      <rect x="68" y="4" width="24" height="12" rx="3" fill="url(#foil)" />
      <rect x="74" y="14" width="12" height="12" fill="url(#foil)" />
      <path d="M128 40 L140 28 L148 36 L136 48 Z" fill="url(#foil)" />
      <circle cx="80" cy="104" r="76" fill="url(#foil)" />
      <circle cx="80" cy="104" r="71" fill="#0C1D49" />
      {Array.from({ length: 60 }, (_, i) => (
        <line key={i} x1="80" y1="36" x2="80" y2={i % 5 === 0 ? 44 : 40} stroke="#F0B82E" strokeWidth={i % 5 === 0 ? 1.6 : 0.7} transform={`rotate(${i * 6} 80 104)`} opacity={i % 5 === 0 ? 1 : 0.6} />
      ))}
      <text fontSize="9.5" letterSpacing="2.6" fill="#E9D9A6" fontFamily="var(--font-latin), sans-serif" fontWeight="600">
        <textPath href="#sealText" startOffset="0">PEAK PERFORMERS • SCIENCE • PERFORMANCE •</textPath>
      </text>
      <circle cx="80" cy="104" r="40" fill="none" stroke="url(#foil)" strokeWidth="0.8" />
      {/* the real Peak logo mark, not a redrawing */}
      <image href="/brand/logo-mark.png" x="42" y="86" width="76" height="32" preserveAspectRatio="xMidYMid meet" />
      <line x1="80" y1="80" x2="80" y2="66" stroke="#5CC8FF" strokeWidth="1.6" strokeLinecap="round" transform="rotate(32 80 104)" />
    </svg>
  );
}

/** The signature writes itself: the outline is drawn first, then the ink fills in. */
function HandSignature({ text }: { text: string }) {
  return (
    <svg viewBox="0 0 360 96" className={`${signatureFont.variable} sig-draw h-[78px] w-[290px]`} role="img" aria-label={`Signed: ${text}`}>
      <text x="180" y="66" textAnchor="middle" fontSize="58" fontFamily="var(--font-signature), cursive" stroke="#F4EBD3" strokeWidth="0.9" style={{ direction: "ltr" }}>
        {text}
      </text>
      <path className="sig-flourish" d="M40 82 C 120 70, 220 92, 330 74" fill="none" stroke="#F0B82E" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

export async function CertificateArt({
  studentName,
  courseTitle,
  issuedOn,
  code,
  verifyUrl,
  completedLine = CERT_COPY.completed,
}: {
  studentName: string;
  courseTitle: string;
  issuedOn: string;
  code: string;
  verifyUrl: string;
  /** The line above the title: a course, or an article exam. */
  completedLine?: string;
}) {
  const qr = await QRCode.toString(verifyUrl, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#F0B82E", light: "#00000000" } });

  return (
    <article
      dir="ltr"
      lang="en"
      data-certificate
      className={`certificate ${certificateSerif.variable} relative mx-auto aspect-[1.414/1] w-full overflow-hidden rounded-[6px] bg-[#07122E] text-center text-white shadow-[0_40px_120px_-40px_rgba(0,0,0,0.8)]`}
    >
      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <defs>
          <linearGradient id="foil" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#9C7A2B" />
            <stop offset="0.3" stopColor="#F7D774" />
            <stop offset="0.5" stopColor="#CDAA45" />
            <stop offset="0.75" stopColor="#FFE9A3" />
            <stop offset="1" stopColor="#A9822F" />
          </linearGradient>
        </defs>
      </svg>

      {/* background: radial glow and a faint diagonal weave */}
      <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_-10%,#1a3a8a_0%,#0C1D49_38%,#07122E_75%)]" />

      {/* frame: outer foil band, inner hairline */}
      <div aria-hidden="true" className="cert-foil absolute inset-[2.2%] rounded-[4px] p-[3px]">
        <div className="h-full w-full rounded-[3px] bg-[#07122E]/90" />
      </div>
      <div aria-hidden="true" className="absolute inset-[3.6%] rounded-[2px] border border-[#CDAA45]/50" />
      <AdaptationBand className="absolute bottom-[17%] left-[4%] h-[15%] w-[92%]" />

      <div className="relative flex h-full flex-col items-center px-[9%] pb-[5.5%] pt-[5.5%]">
        <Image src="/brand/logo.png" alt="Peak Performers" width={914} height={827} className="h-[11%] w-auto" />

        <h1 className="cert-foil-text mt-[2.2%] font-[family-name:var(--font-cert)] text-[clamp(30px,6.2vw,74px)] font-semibold uppercase leading-none tracking-[0.18em]">
          {CERT_COPY.title}
        </h1>
        <p className="mt-[0.8%] text-[clamp(10px,1.25vw,15px)] font-semibold uppercase tracking-[0.55em] text-[#E9D9A6]">{CERT_COPY.subtitle}</p>

        <p className="mt-[3%] font-[family-name:var(--font-cert)] text-[clamp(13px,1.7vw,21px)] italic text-[#C9D3E6]">{CERT_COPY.presented}</p>
        <p data-student className="mt-[0.6%] font-[family-name:var(--font-cert)] text-[clamp(30px,5.4vw,66px)] font-medium italic leading-tight text-white">
          {studentName}
        </p>
        <svg viewBox="0 0 400 14" className="h-[14px] w-[42%]" aria-hidden="true">
          <path d="M0 7 H160 M240 7 H400" stroke="url(#foil)" strokeWidth="1.2" />
          <path d="M170 7 L200 1 L230 7 L200 13 Z" fill="url(#foil)" />
        </svg>

        <p className="mt-[1.6%] font-[family-name:var(--font-cert)] text-[clamp(13px,1.7vw,21px)] italic text-[#C9D3E6]">{completedLine}</p>
        <p data-course-title className="cert-foil-text mt-[0.6%] max-w-[80%] font-[family-name:var(--font-cert)] text-[clamp(20px,3vw,38px)] font-semibold leading-tight">
          {courseTitle}
        </p>
        <p className="mt-[1%] text-[clamp(9px,1vw,12px)] uppercase tracking-[0.3em] text-[#8593AB]">{CERT_COPY.issuer}</p>

        <div className="mt-auto grid w-full grid-cols-[1fr_auto_1fr] items-end gap-[3%]">
          <div className="flex items-end gap-4 text-start">
            <div className="h-[clamp(52px,7vw,84px)] w-[clamp(52px,7vw,84px)] shrink-0 rounded-[4px] bg-[#07122E]/70 p-1.5 ring-1 ring-[#CDAA45]/50 [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: qr }} />
            <div className="grid gap-1.5 text-[clamp(9px,1vw,12.5px)]">
              <p>
                <span className="block uppercase tracking-[0.2em] text-[#8593AB]">{CERT_COPY.issued}</span>
                <span className="text-white">{issuedOn}</span>
              </p>
              <p>
                <span className="block uppercase tracking-[0.2em] text-[#8593AB]">{CERT_COPY.id}</span>
                <span data-code className="font-semibold tracking-[0.12em] text-white">{code}</span>
              </p>
            </div>
          </div>

          <Seal />

          <div data-signature className="flex flex-col items-center">
            <HandSignature text={SIGNER.signature} />
            <div className="h-px w-[86%] bg-gradient-to-r from-transparent via-[#CDAA45] to-transparent" />
            <p className="mt-2 text-[clamp(11px,1.25vw,15px)] font-semibold uppercase tracking-[0.18em] text-white">{SIGNER.name}</p>
            <p className="text-[clamp(9px,1vw,12px)] uppercase tracking-[0.22em] text-[#8593AB]">
              {SIGNER.role}, {SIGNER.organisation}
            </p>
          </div>
        </div>
      </div>
    </article>
  );
}
