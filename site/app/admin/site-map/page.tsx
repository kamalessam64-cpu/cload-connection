import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { COLLECTIONS, type CollectionName } from "@/lib/collections";

type Row = { page: string; view: string; text: string[]; lists: CollectionName[]; other?: { label: string; href: string }[] };

/** Every public page, and the admin screens that change each part of it. */
const ROWS: Row[] = [
  { page: "Home", view: "/ar", text: ["home", "about", "why", "method", "proof", "team", "consult", "social", "curve"], lists: ["branches", "work", "team", "testimonials", "partners", "photos"] },
  { page: "Menu and footer (every page)", view: "/ar", text: ["nav", "footer"], lists: ["links", "branches"] },
  { page: "Courses and course pages", view: "/ar/courses", text: ["courses", "enroll", "outline", "myCourses", "learn"], lists: ["photos"], other: [{ label: "Courses, modules, lessons, uploads", href: "/admin" }] },
  { page: "Exams and certificates", view: "/ar/certificates", text: ["exam", "certificate"], lists: [], other: [{ label: "Exam answers to review", href: "/admin/reviews" }] },
  { page: "Branch pages (Academy, Facilities, Corporate, Coaching)", view: "/ar/branches/academy", text: ["branch", "branchRequest"], lists: ["branches", "branchPages", "work", "testimonials", "partners"] },
  { page: "Online coaching", view: "/ar/coaching", text: ["coaching", "faq", "train"], lists: ["packages", "faq", "photos"], other: [{ label: "Coach applications", href: "/admin/coaches" }] },
  { page: "Knowledge hub", view: "/ar/hub", text: ["hub"], lists: ["articles", "photos"] },
  { page: "Events", view: "/ar/events", text: ["events"], lists: ["events", "photos"], other: [{ label: "Who signed up", href: "/admin/registrations" }] },
  { page: "Careers", view: "/ar/careers", text: ["careers"], lists: ["jobs", "photos"], other: [{ label: "Job applications", href: "/admin/applications" }] },
  { page: "Science", view: "/ar/science", text: ["science", "references"], lists: ["science", "references"] },
  { page: "Contact", view: "/ar/contact", text: ["contact"], lists: [], other: [{ label: "Messages received", href: "/admin/inbox" }] },
  { page: "Search", view: "/ar/search", text: ["search"], lists: ["photos"] },
  { page: "Account, sign in, password reset", view: "/ar/account", text: ["account", "reset"], lists: [], other: [{ label: "Students and access", href: "/admin/students" }] },
  { page: "Privacy", view: "/ar/privacy", text: ["privacy"], lists: [] },
  { page: "Page not found", view: "/ar/this-page-does-not-exist", text: ["notFound"], lists: [] },
];

export default async function SiteMapPage() {
  await requireAdmin();
  return (
    <div>
      <h1 className="mb-2 text-[36px]">Site map</h1>
      <p className="mb-10 max-w-[720px] text-[14px] text-ash">
        Every page of the site and where to change it. Text is edited in English and Arabic side by side; lists (branches, coaches, events, photos and so on) can be added to, edited, reordered or removed.
      </p>
      <div className="grid gap-4">
        {ROWS.map((r) => (
          <section key={r.page} className="rounded-[20px] border border-white/10 bg-navy-deep p-5" data-site-map-row>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-[20px] text-white">{r.page}</h2>
              <a href={r.view} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[13px] text-sky underline">
                View <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
            <div className="mt-3 flex flex-wrap gap-2 text-[13px]">
              {r.text.map((ns) => (
                <Link key={ns} href={`/admin/content/text?ns=${ns}`} className="rounded-full border border-gold/40 px-3 py-1.5 text-gold hover:border-gold">
                  Text: {ns}
                </Link>
              ))}
              {r.lists.map((n) => (
                <Link key={n} href={`/admin/content/${n}`} className="rounded-full border border-sky/40 px-3 py-1.5 text-sky hover:border-sky">
                  {COLLECTIONS[n].title}
                </Link>
              ))}
              {r.other?.map((o) => (
                <Link key={o.href} href={o.href} className="rounded-full border border-white/25 px-3 py-1.5 text-mist hover:border-white">
                  {o.label}
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
