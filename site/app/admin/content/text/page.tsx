import Link from "next/link";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { Textarea } from "@/components/ui/input";
import { requireAdmin } from "@/lib/auth";
import { listSiteText } from "@/lib/repo";
import { flatten } from "@/lib/site-text";
import enMessages from "@/messages/en.json";
import arMessages from "@/messages/ar.json";
import { saveSiteTextAction } from "../../actions";

const NAMES: Record<string, string> = {
  nav: "Menu",
  footer: "Footer",
  home: "Home page",
  curve: "Growth curve",
  about: "About",
  why: "Why Peak",
  branch: "Branch pages",
  courses: "Courses",
  enroll: "Course enrolment card",
  tabs: "Course tabs",
  faq: "Course questions",
  consult: "Advice box",
  learn: "Lesson player",
  exam: "Exams",
  certificate: "Certificate pages",
  account: "Accounts",
  contact: "Contact",
  science: "Science page",
  references: "Reference organizations",
  team: "Coach section",
  proof: "Recent work",
  method: "Training series",
  notFound: "Page not found",
};

export default async function SiteTextPage({ searchParams }: { searchParams: Promise<{ ns?: string; q?: string }> }) {
  await requireAdmin();
  const { ns, q } = await searchParams;
  const en = flatten(enMessages as never);
  const ar = new Map(flatten(arMessages as never).map((x) => [x.key, x.value]));
  const [oEn, oAr] = await Promise.all([listSiteText("en"), listSiteText("ar")]);
  const overEn = new Map(oEn.map((x) => [x.key, x.value]));
  const overAr = new Map(oAr.map((x) => [x.key, x.value]));
  const namespaces = [...new Set(en.map((x) => x.key.split(".")[0]))];
  const current = ns && namespaces.includes(ns) ? ns : namespaces.includes("home") ? "home" : namespaces[0];
  const query = (q ?? "").trim().toLowerCase();
  const rows = en.filter((x) =>
    query
      ? [x.key, x.value, ar.get(x.key) ?? "", overEn.get(x.key) ?? "", overAr.get(x.key) ?? ""].some((v) => v.toLowerCase().includes(query))
      : x.key.startsWith(`${current}.`),
  );
  const editedCount = (n: string) => [...overEn.keys(), ...overAr.keys()].filter((k) => k.startsWith(`${n}.`)).length;

  return (
    <div>
      <Link href="/admin/content" className="text-[14px] text-ash hover:text-white">
        Site content
      </Link>
      <h1 className="mb-6 mt-2 text-[36px]">All site text</h1>
      <form method="get" className="mb-8 flex max-w-[560px] gap-3">
        <input
          name="q"
          defaultValue={q ?? ""}
          placeholder="Search any word, in English or Arabic"
          data-text-search
          className="w-full rounded-[16px] bg-navy-deep px-4 py-3 text-white outline-none placeholder:text-ash focus:ring-1 focus:ring-gold"
        />
        <button className="rounded-full border border-white/30 px-5 text-[14px] hover:border-gold">Search</button>
      </form>

      <div className="grid gap-8 lg:grid-cols-[220px_1fr]">
        <nav className="flex flex-wrap gap-2 lg:flex-col lg:gap-1">
          {namespaces.map((n) => (
            <Link
              key={n}
              href={`/admin/content/text?ns=${n}`}
              data-ns={n}
              className={`rounded-[12px] px-3 py-2 text-[14px] ${!query && n === current ? "bg-gold text-navy" : "text-white/80 hover:bg-white/5"}`}
            >
              {NAMES[n] ?? n}
              {editedCount(n) > 0 && <span className="ms-2 text-[12px] opacity-70">({editedCount(n)} edited)</span>}
            </Link>
          ))}
        </nav>

        <form action={saveSiteTextAction.bind(null, query ? "" : current)} className="grid gap-5" data-text-form>
          {query && <p className="text-[14px] text-ash">{rows.length} matches. Open a section to edit its text.</p>}
          {rows.map((r) => (
            <div key={r.key} className="rounded-[16px] border border-white/10 bg-navy-deep p-4" data-text-key={r.key}>
              <p className="mb-3 text-[12px] text-ash">
                {r.key}
                {(overEn.has(r.key) || overAr.has(r.key)) && <span className="ms-2 text-gold">edited</span>}
              </p>
              {query ? (
                <Link href={`/admin/content/text?ns=${r.key.split(".")[0]}`} className="text-white hover:text-gold">
                  {overEn.get(r.key) ?? r.value}
                </Link>
              ) : (
                <div className="grid gap-3 md:grid-cols-2">
                  <Textarea name={`en::${r.key}`} defaultValue={overEn.get(r.key) ?? r.value} className="min-h-[64px]" aria-label={`${r.key} English`} />
                  <Textarea name={`ar::${r.key}`} defaultValue={overAr.get(r.key) ?? ar.get(r.key) ?? ""} dir="rtl" className="min-h-[64px]" aria-label={`${r.key} Arabic`} />
                </div>
              )}
            </div>
          ))}
          {!query && (
            <SubmitButton className="sticky bottom-4 w-fit" data-save-text pendingText="Saving">
              Save this section
            </SubmitButton>
          )}
          <p className="text-[13px] text-ash">
            To go back to the original wording, clear the field and save. Words in curly brackets, like {"{name}"}, are filled in by the site; keep them as they are.
          </p>
        </form>
      </div>
    </div>
  );
}
