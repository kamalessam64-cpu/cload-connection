import { getTranslations } from "next-intl/server";

const KEYS = ["a", "b", "c", "d", "e", "f"] as const;

const icon = { fill: "none", stroke: "#F0B82E", strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

function Icon({ k }: { k: (typeof KEYS)[number] }) {
  return (
    <svg viewBox="0 0 40 40" className="h-10 w-10" aria-hidden="true">
      {k === "a" && (<><circle cx="20" cy="13" r="6" {...icon} /><path d="M8 34c1-8 6-12 12-12s11 4 12 12" {...icon} /></>)}
      {k === "b" && (<><path d="M6 32h8v-8h8v-8h8V8" {...icon} /><path d="M6 32h28" {...icon} opacity="0.5" /></>)}
      {k === "c" && (<><rect x="5" y="9" width="30" height="19" rx="2" {...icon} /><path d="M14 33h12" {...icon} /></>)}
      {k === "d" && (<><rect x="7" y="7" width="26" height="20" rx="2" {...icon} /><circle cx="20" cy="30" r="4" {...icon} /><path d="M12 14h16M12 19h10" {...icon} /></>)}
      {k === "e" && (<><path d="M6 20h6l4-10 6 20 4-10h8" {...icon} /></>)}
      {k === "f" && (<><path d="M20 5 6 12l14 7 14-7z" {...icon} /><path d="M6 20l14 7 14-7M6 28l14 7 14-7" {...icon} /></>)}
    </svg>
  );
}

export async function WhyPeak() {
  const t = await getTranslations("why");
  return (
    <section className="mx-auto max-w-[1280px] px-6 py-[60px] md:py-[100px]">
      <h2 className="max-w-[760px] text-[38px] leading-[1.1] tracking-[-1.4px] md:text-heading">{t("title")}</h2>
      <p className="mt-6 max-w-[560px] text-body text-mist">{t("intro")}</p>
      <div className="mt-14 grid gap-x-12 gap-y-14 md:grid-cols-2 lg:grid-cols-3">
        {KEYS.map((k) => (
          <div key={k} data-why>
            <Icon k={k} />
            <h3 className="mt-5 text-[24px] leading-snug">{t(`${k}.title`)}</h3>
            <p className="mt-3 max-w-[360px] text-[16px] text-mist">{t(`${k}.text`)}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
