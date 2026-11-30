import { INSTAGRAM_URL, branches as seedBranches } from "@/content/branches";
import { referenceOrgs as seedReferences } from "@/content/references";
import { science as seedScience } from "@/content/science";
import { team as seedTeam } from "@/content/team";
import { parseExam } from "@/lib/exam";
import { articles as seedArticles, events as seedEvents } from "@/content/hub";
import { faq as seedFaq } from "@/content/faq";
import { branchDetails as seedBranchDetails } from "@/content/branch-details";

/**
 * Editable lists of site content. Each list starts from what is written in /content and,
 * once the admin saves it, lives in the database. Fields are described here once and drive
 * both the admin editor and the cleaning of what it sends.
 */

export type FieldType = "text" | "textarea" | "bi" | "biText" | "image" | "file" | "video" | "url" | "select" | "month" | "date" | "number" | "bool" | "lines" | "exam";

export type FieldSpec = {
  key: string;
  label: string;
  type: FieldType;
  required?: boolean;
  help?: string;
  /** For select fields. "branches" means: the current branch list. */
  options?: { value: string; label: string }[] | "branches";
  /** For select fields: an empty choice ("none") is allowed and is the default. */
  allowNone?: boolean;
};

export type Item = Record<string, unknown> & { id: string };

export type CollectionSpec = {
  title: string;
  description: string;
  singular: string;
  plural: string;
  /** Field shown as the card title in the editor. */
  labelField: string;
  fields: FieldSpec[];
};

export const SOCIAL_PLATFORMS = ["instagram", "whatsapp", "facebook", "tiktok", "youtube", "linkedin", "website"] as const;

export const PHOTO_PAGES = ["home", "courses", "hub", "events", "careers", "coaching", "search"] as const;
export type PhotoPage = (typeof PHOTO_PAGES)[number];

type PagePhoto = { image: string; alt: { en: string; ar: string }; credit: string; creditUrl: string };

/**
 * The photo at the top of each page, with a full description of what it shows (read by screen readers and
 * shown when images do not load). Peak's own photos for its own work; free-licensed web photos elsewhere.
 */
export const DEFAULT_PHOTOS: Record<PhotoPage, PagePhoto> = {
  home: {
    image: "/photos/strength-workshop.webp",
    alt: {
      en: "A Peak coach explains a kettlebell drill in an outdoor training area while a participant holds the kettlebell at her chest; the day’s workout is written on a whiteboard behind them.",
      ar: "مدرب من Peak بيشرح تمرين كيتل بل في منطقة تدريب مفتوحة، ومشتركة ماسكة الكيتل بل قدام صدرها، ووراهم سبورة مكتوب عليها تمرين اليوم.",
    },
    credit: "Photo: Peak Performers",
    creditUrl: "",
  },
  courses: {
    image: "/photos/web/coaching-course.webp",
    alt: {
      en: "A coaching course in a functional training gym: participants do pull-ups, rope climbs and floor exercises on a rig while a coach walks between the stations.",
      ar: "كورس تدريب في جيم فانكشنال: المشتركين بيعملوا عقلة وتسلق حبل وتمارين أرضية على الريج، والمدرب بيلف بين المحطات.",
    },
    credit: "Photo: U.S. Air Force, Airman 1st Class Gabrielle Hain, public domain, via Wikimedia Commons",
    creditUrl: "https://commons.wikimedia.org/wiki/File:Founding_the_Advanced_Peer_Fitness_Leader_Course;_the_coach_behind_the_culture_(9892561).jpg",
  },
  hub: {
    image: "/photos/web/deadlift-gym.webp",
    alt: {
      en: "Close-up of an athlete setting up a deadlift: knees bent, back flat, both hands gripping a loaded barbell on the gym floor.",
      ar: "لقطة قريبة للاعب بيجهز للـ deadlift: ركبه مثنية، ضهره مفرود، وإيديه الاتنين ماسكين بار عليه أوزان على أرض الجيم.",
    },
    credit: "Photo: Nenad Stojkovic, CC BY 2.0, via Wikimedia Commons",
    creditUrl: "https://commons.wikimedia.org/wiki/File:Fit_young_man_doing_deadlift_exercise_in_gym.jpg",
  },
  events: {
    image: "/photos/ugd.webp",
    alt: {
      en: "Kamal El-Azab presenting Peak's employee development workshop to a room of company staff.",
      ar: "كمال العزب بيقدم ورشة Peak لتطوير أداء الموظفين قدام موظفين الشركة.",
    },
    credit: "Photo: Peak Performers",
    creditUrl: "",
  },
  coaching: {
    image: "/photos/web/coach-client-plan.webp",
    alt: {
      en: "A personal trainer and a client sit side by side on a gym bench, reviewing a training plan on his clipboard.",
      ar: "مدرب شخصي وعميلة قاعدين جنب بعض على دكة في الجيم وبيراجعوا خطة التمرين على الكليب بورد.",
    },
    credit: "Photo: Vitaly Gariev, Pexels",
    creditUrl: "https://www.pexels.com/photo/personal-trainer-guiding-client-in-gym-setting-39219680/",
  },
  careers: {
    image: "/photos/web/coaching-course.webp",
    alt: {
      en: "A coaching course in a functional training gym: participants do pull-ups, rope climbs and floor exercises on a rig while a coach walks between the stations.",
      ar: "كورس تدريب في جيم فانكشنال: المشتركين بيعملوا عقلة وتسلق حبل وتمارين أرضية على الريج، والمدرب بيلف بين المحطات.",
    },
    credit: "Photo: U.S. Air Force, Airman 1st Class Gabrielle Hain, public domain, via Wikimedia Commons",
    creditUrl: "https://commons.wikimedia.org/wiki/File:Founding_the_Advanced_Peer_Fitness_Leader_Course;_the_coach_behind_the_culture_(9892561).jpg",
  },
  search: {
    image: "/photos/web/barbell-training.webp",
    alt: {
      en: "A man in a grey hoodie, seen from behind, grips a loaded barbell resting on his upper back inside a gym squat rack.",
      ar: "راجل لابس هودي رمادي من ضهره، ماسك بار عليه أوزان على أعلى ضهره جوه راك السكوات في الجيم.",
    },
    credit: "Photo: Nenad Stojkovic, CC BY 2.0, via Wikimedia Commons",
    creditUrl: "https://commons.wikimedia.org/wiki/File:Young_attractive_man_athlete_doing_exercise_with_the_barbell_in_the_gym.jpg",
  },
};

export const COLLECTIONS = {
  branches: {
    title: "Branches",
    description: "The branches shown on the home page and their own pages. The id becomes the web address.",
    singular: "branch",
    plural: "branches",
    labelField: "title",
    fields: [
      { key: "title", label: "Title", type: "bi", required: true },
      { key: "summary", label: "Summary", type: "biText", required: true },
      {
        key: "status",
        label: "Status",
        type: "select",
        options: [
          { value: "coming-soon", label: "Opening soon" },
          { value: "live", label: "Open now" },
        ],
      },
      { key: "photo", label: "Photo (home page card and branch page)", type: "image" },
    ],
  },
  work: {
    title: "Recent work",
    description: "Dated work shown on the home page and on each branch page.",
    singular: "work item",
    plural: "work items",
    labelField: "text",
    fields: [
      { key: "branch", label: "Branch", type: "select", options: "branches", required: true },
      { key: "text", label: "What happened", type: "biText", required: true },
      { key: "date", label: "Month (YYYY-MM)", type: "month", required: true },
      { key: "source", label: "Link (Instagram post or article)", type: "url" },
      { key: "image", label: "Photo", type: "image" },
      { key: "imageAlt", label: "Photo description (for screen readers)", type: "bi" },
    ],
  },
  team: {
    title: "Team",
    description: "Coaches shown in the coach section and on course pages.",
    singular: "coach",
    plural: "coaches",
    labelField: "name",
    fields: [
      { key: "name", label: "Name", type: "bi", required: true },
      { key: "role", label: "Role", type: "bi", required: true },
      { key: "bio", label: "Short bio", type: "biText" },
      { key: "photo", label: "Portrait", type: "image" },
      { key: "credentials", label: "Credentials (one per line)", type: "lines" },
    ],
  },
  science: {
    title: "Science sources",
    description: "Principles with their sources. Entries without a citation stay hidden on the live site.",
    singular: "source",
    plural: "sources",
    labelField: "principle",
    fields: [
      { key: "principle", label: "Principle", type: "bi", required: true },
      { key: "mechanism", label: "How it works", type: "biText", required: true },
      { key: "citation", label: "Citation (author, year, title)", type: "text" },
      { key: "url", label: "Link to the source", type: "url" },
    ],
  },
  references: {
    title: "Reference organizations",
    description: "Organizations listed on the science page.",
    singular: "organization",
    plural: "organizations",
    labelField: "name",
    fields: [
      { key: "short", label: "Short name", type: "text", required: true },
      { key: "name", label: "Full name", type: "bi", required: true },
      { key: "url", label: "Website", type: "url", required: true },
    ],
  },
  articles: {
    title: "Knowledge hub",
    description: "Articles, videos and downloads, open to everyone. Add an exam to an article and readers who pass it get a certificate.",
    singular: "item",
    plural: "items",
    labelField: "title",
    fields: [
      { key: "title", label: "Title", type: "bi", required: true },
      {
        key: "kind",
        label: "Type",
        type: "select",
        options: [
          { value: "article", label: "Article" },
          { value: "video", label: "Video" },
          { value: "download", label: "Download" },
        ],
      },
      {
        key: "topic",
        label: "Topic",
        type: "select",
        options: [
          { value: "training", label: "Training" },
          { value: "science", label: "Sport science" },
          { value: "nutrition", label: "Nutrition" },
          { value: "recovery", label: "Recovery" },
          { value: "coaching", label: "Coaching" },
          { value: "business", label: "Corporate and facilities" },
        ],
      },
      { key: "summary", label: "Short summary", type: "biText", required: true },
      { key: "body", label: "Full text", type: "biText", help: "Use **bold**, ### headings and - lists." },
      { key: "image", label: "Cover photo", type: "image" },
      { key: "imageAlt", label: "Photo description (what the photo shows, for readers and screen readers)", type: "biText" },
      { key: "imageCredit", label: "Photo credit (photographer, license)", type: "text" },
      { key: "imageCreditUrl", label: "Photo source link", type: "url" },
      { key: "link", label: "Video or outside link", type: "url", help: "YouTube, Instagram or any page. Videos open from here." },
      { key: "file", label: "File to download", type: "file" },
      { key: "author", label: "Author", type: "text" },
      { key: "date", label: "Publish date", type: "date", required: true },
      { key: "exam", label: "Exam after the article (readers who pass get a certificate)", type: "exam" },
    ],
  },
  events: {
    title: "Events",
    description: "Workshops, courses and visits shown on the events calendar. Past events move to the past list on their own.",
    singular: "event",
    plural: "events",
    labelField: "title",
    fields: [
      { key: "title", label: "Title", type: "bi", required: true },
      { key: "summary", label: "Summary", type: "biText", required: true },
      { key: "month", label: "Month (YYYY-MM)", type: "month", required: true },
      { key: "day", label: "Day of the month (empty if not fixed yet)", type: "number" },
      { key: "time", label: "Time or timing note", type: "bi", help: "For example 7:00 PM Cairo, or Mid-November." },
      {
        key: "mode",
        label: "Format",
        type: "select",
        options: [
          { value: "online", label: "Online" },
          { value: "in-person", label: "In person" },
          { value: "hybrid", label: "Hybrid" },
        ],
      },
      { key: "venue", label: "Place", type: "bi" },
      { key: "branch", label: "Branch", type: "select", options: "branches" },
      { key: "seats", label: "Seats (empty for no limit)", type: "number" },
      { key: "priceEgp", label: "Price in EGP (0 for free, empty to hide)", type: "number" },
      { key: "link", label: "Details or outside sign-up link", type: "url", help: "Empty: people register on this site." },
      { key: "image", label: "Photo", type: "image" },
    ],
  },
  jobs: {
    title: "Careers",
    description: "Open roles on the careers page. People can always send a general application, even when no role is open.",
    singular: "role",
    plural: "roles",
    labelField: "title",
    fields: [
      { key: "title", label: "Role title", type: "bi", required: true },
      { key: "open", label: "Open for applications (shown on the careers page)", type: "bool" },
      { key: "branch", label: "Branch", type: "select", options: "branches" },
      {
        key: "type",
        label: "Type",
        type: "select",
        options: [
          { value: "full-time", label: "Full time" },
          { value: "part-time", label: "Part time" },
          { value: "freelance", label: "Freelance / per session" },
          { value: "internship", label: "Internship" },
        ],
      },
      { key: "location", label: "Location", type: "bi", help: "For example Cairo, Alexandria or Remote." },
      { key: "summary", label: "Short description", type: "biText", required: true },
      { key: "duties", label: "What you will do (one per line)", type: "lines" },
      { key: "requirements", label: "What we look for (one per line)", type: "lines" },
      { key: "closes", label: "Applications close on (optional)", type: "date" },
    ],
  },
  packages: {
    title: "Coaching packages",
    description: "Online coaching packages and prices on the Online Coaching page. With none shown, the page asks visitors to contact you about prices.",
    singular: "package",
    plural: "packages",
    labelField: "title",
    fields: [
      { key: "title", label: "Package name", type: "bi", required: true },
      { key: "open", label: "Show on the coaching page", type: "bool" },
      { key: "featured", label: "Mark as most popular", type: "bool" },
      { key: "summary", label: "Who it is for (short)", type: "biText" },
      { key: "includes", label: "What is included (one per line)", type: "lines" },
      { key: "priceEgp", label: "Price in EGP (empty: ask for price)", type: "number" },
      {
        key: "period",
        label: "Price is for",
        type: "select",
        options: [
          { value: "month", label: "One month" },
          { value: "3-months", label: "Three months" },
          { value: "6-months", label: "Six months" },
          { value: "once", label: "One-time" },
        ],
      },
      { key: "discountPercent", label: "Discount % (optional, shows the red sign)", type: "number" },
      { key: "discountEnds", label: "Discount ends on (optional)", type: "date" },
    ],
  },
  branchPages: {
    title: "Branch pages",
    description: "The Facilities and Corporate pages: the promise, services, steps, a real story and the request form. Empty fields stay hidden.",
    singular: "branch page",
    plural: "branch pages",
    labelField: "heroTitle",
    fields: [
      { key: "branch", label: "Branch", type: "select", required: true, options: "branches" },
      {
        key: "form",
        label: "Request form",
        type: "select",
        options: [
          { value: "facility", label: "For facilities (facility name, city, members)" },
          { value: "corporate", label: "For companies (company, team size, on-site or online)" },
          { value: "general", label: "General (message only)" },
        ],
      },
      { key: "heroTitle", label: "Main promise (big title)", type: "bi", required: true },
      { key: "heroBody", label: "Who it is for (one or two sentences)", type: "biText" },
      { key: "cta", label: "Main button text", type: "bi" },
      { key: "services", label: "Services (one per line, as Name: short description)", type: "lines" },
      { key: "steps", label: "How it works (one step per line)", type: "lines" },
      { key: "storyTitle", label: "Story title (a real client or partner)", type: "bi" },
      { key: "story", label: "Story (what you did, what changed; only real facts)", type: "biText" },
      { key: "storyImage", label: "Story photo", type: "image" },
      { key: "storyImageAlt", label: "Story photo description", type: "biText" },
      { key: "storyLink", label: "Story link (for example the Instagram post)", type: "url" },
      { key: "quote", label: "Testimonial (real words from the client, with their permission)", type: "biText" },
      { key: "quoteBy", label: "Testimonial by (name, role, company)", type: "text" },
    ],
  },
  testimonials: {
    title: "Testimonials",
    description: "Real words from clients, partners and students. Shown only when you tick that you have their permission.",
    singular: "testimonial",
    plural: "testimonials",
    labelField: "name",
    fields: [
      { key: "quote", label: "What they said (their real words)", type: "biText", required: true },
      { key: "name", label: "Name", type: "text", required: true },
      { key: "role", label: "Role (for example Head of HR)", type: "bi" },
      { key: "organization", label: "Company, club or facility", type: "text" },
      { key: "branch", label: "Show on this branch page too (optional)", type: "select", options: "branches", allowNone: true },
      { key: "photo", label: "Photo (optional, with permission)", type: "image" },
      { key: "approved", label: "I have their permission to publish this", type: "bool" },
    ],
  },
  partners: {
    title: "Partner logos",
    description: "Logos of facilities, companies and organizations you work with. Shown only when you tick that you have permission.",
    singular: "partner",
    plural: "partners",
    labelField: "name",
    fields: [
      { key: "name", label: "Name", type: "text", required: true },
      { key: "logo", label: "Logo (PNG or SVG with a transparent background works best)", type: "image", required: true },
      { key: "url", label: "Their website (optional)", type: "url" },
      { key: "branch", label: "Show on this branch page too (optional)", type: "select", options: "branches", allowNone: true },
      { key: "approved", label: "I have permission to show this logo", type: "bool" },
    ],
  },
  faq: {
    title: "Coaching questions",
    description: "Questions and answers on the Online Coaching page. A question with no answer stays hidden until you write one.",
    singular: "question",
    plural: "questions",
    labelField: "question",
    fields: [
      { key: "question", label: "Question", type: "bi", required: true },
      { key: "answer", label: "Answer (empty: hidden on the site)", type: "biText" },
    ],
  },
  photos: {
    title: "Page photos",
    description: "The big photo at the top of each page. Upload Instagram or stock photos; a page with no photo uses Peak's own.",
    singular: "photo",
    plural: "photos",
    labelField: "page",
    fields: [
      {
        key: "page",
        label: "Page",
        type: "select",
        required: true,
        options: PHOTO_PAGES.map((p) => ({ value: p, label: p[0].toUpperCase() + p.slice(1) })),
      },
      { key: "image", label: "Photo (empty: Peak's own photo)", type: "image" },
      { key: "alt", label: "Photo description (what the photo shows)", type: "biText" },
      { key: "video", label: "Intro video (optional): upload a clip or paste a YouTube or Vimeo link", type: "video", help: "Shown as \"Watch the video\" in the top area. It never plays until someone taps it." },
      { key: "credit", label: "Credit (photographer, license)", type: "text" },
      { key: "creditUrl", label: "Photo source link", type: "url" },
    ],
  },
  links: {
    title: "Contact and social links",
    description: "The links in the site footer: Instagram, WhatsApp, Facebook, TikTok, YouTube, LinkedIn or any other page. Add, remove or reorder them here.",
    singular: "link",
    plural: "links",
    labelField: "label",
    fields: [
      {
        key: "platform",
        label: "Type",
        type: "select",
        required: true,
        options: SOCIAL_PLATFORMS.map((p) => ({ value: p, label: p[0].toUpperCase() + p.slice(1) })),
      },
      { key: "label", label: "Text shown (for example @peakperformers.co)", type: "text", required: true },
      { key: "url", label: "Link (for WhatsApp: https://wa.me/20 followed by the number without the first 0)", type: "url", required: true },
    ],
  },
} satisfies Record<string, CollectionSpec>;

export type CollectionName = keyof typeof COLLECTIONS;

export const isCollection = (name: string): name is CollectionName => name in COLLECTIONS;

// ---------- seeds from /content ----------

export function defaultItems(name: CollectionName): Item[] {
  switch (name) {
    case "branches":
      return seedBranches.map((b) => ({ id: b.slug, title: b.title, summary: b.summary, status: b.status, photo: b.photo }));
    case "work":
      return seedBranches.flatMap((b) =>
        b.proof.map((p, i) => ({
          id: `${b.slug}-${p.date}-${i + 1}`,
          branch: b.slug,
          text: p.text,
          date: p.date,
          source: p.source,
          image: p.image ?? "",
          imageAlt: p.imageAlt ?? { en: "", ar: "" },
        })),
      );
    case "team":
      return seedTeam.map((c) => ({ id: c.id, name: c.name, role: c.role, bio: c.bio, photo: c.photo, credentials: c.credentials }));
    case "science":
      return seedScience.map((s, i) => ({ id: `source-${i + 1}`, principle: s.principle, mechanism: s.mechanism, citation: s.source?.citation ?? "", url: s.source?.url ?? "" }));
    case "references":
      return seedReferences.map((r) => ({ id: r.id, short: r.short, name: r.name, url: r.url }));
    case "articles":
      return seedArticles.map((a) => ({ ...a, file: "" }));
    case "events":
      return seedEvents.map((e) => ({ ...e }));
    case "jobs":
    case "packages":
    case "testimonials":
    case "partners":
      return [];
    case "faq":
      return seedFaq.map((q) => ({ ...q }));
    case "branchPages":
      return seedBranchDetails.map((d) => ({ ...d }));
    case "photos":
      return PHOTO_PAGES.map((page) => ({ id: page, page, ...DEFAULT_PHOTOS[page] }));
    case "links":
      return [{ id: "instagram", platform: "instagram", label: "@peakperformers.co", url: INSTAGRAM_URL }];
  }
}

// ---------- cleaning what the editor sends ----------

const str = (v: unknown, max = 4000) => (typeof v === "string" ? v.trim().slice(0, max) : "");

function bi(v: unknown, max = 4000) {
  const o = (v ?? {}) as Record<string, unknown>;
  const en = str(o.en, max);
  const ar = str(o.ar, max);
  return { en: en || ar, ar: ar || en };
}

function lines(v: unknown) {
  const o = (v ?? {}) as Record<string, unknown>;
  const split = (x: unknown) =>
    (Array.isArray(x) ? x.map(String) : String(x ?? "").split("\n"))
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 30);
  return { en: split(o.en), ar: split(o.ar) };
}

/** Links may be absolute web addresses or paths on this site. Anything else (javascript:, data:) is dropped. */
function safeUrl(v: unknown): string {
  const s = str(v, 1000);
  if (!s) return "";
  if (s.startsWith("/") && !s.startsWith("//")) return s;
  try {
    const u = new URL(s);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : "";
  } catch {
    return "";
  }
}

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

function isEmpty(v: unknown, type: FieldType): boolean {
  if (type === "bi" || type === "biText") return !(v as { en: string }).en;
  if (type === "lines") return (v as { en: string[] }).en.length === 0;
  return v === "";
}

export function sanitizeItems(name: CollectionName, raw: unknown, branchIds?: string[]): Item[] {
  const spec: CollectionSpec = COLLECTIONS[name];
  const validBranches = branchIds ?? defaultItems("branches").map((b) => b.id);
  const out: Item[] = [];
  const used = new Set<string>();

  for (const r of Array.isArray(raw) ? raw.slice(0, 200) : []) {
    const row = (r ?? {}) as Record<string, unknown>;
    const item: Item = { id: "" };
    let ok = true;
    for (const f of spec.fields) {
      let v: unknown;
      switch (f.type) {
        case "text":
          v = str(row[f.key], 600);
          break;
        case "textarea":
          v = str(row[f.key]);
          break;
        case "bi":
          v = bi(row[f.key], 600);
          break;
        case "biText":
          v = bi(row[f.key], 60000); // long enough for a full article
          break;
        case "lines":
          v = lines(row[f.key]);
          break;
        case "image":
        case "file":
        case "video":
        case "url":
          v = safeUrl(row[f.key]);
          break;
        case "month": {
          const m = str(row[f.key], 7);
          v = /^\d{4}-(0[1-9]|1[0-2])$/.test(m) ? m : "";
          break;
        }
        case "date": {
          const d = str(row[f.key], 10);
          v = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(d) ? d : "";
          break;
        }
        case "number": {
          const raw = typeof row[f.key] === "number" ? String(row[f.key]) : str(row[f.key], 12);
          const n = Number(raw);
          v = raw !== "" && Number.isFinite(n) && n >= 0 && n <= 10_000_000 ? String(Math.round(n)) : "";
          break;
        }
        case "bool":
          v = row[f.key] === true || row[f.key] === "true" || row[f.key] === "on";
          break;
        case "exam": {
          // auto-graded questions only: essays would need a person to mark them
          const exam = parseExam(typeof row[f.key] === "string" ? (row[f.key] as string) : JSON.stringify(row[f.key] ?? ""));
          const questions = exam?.questions.filter((q) => q.type !== "essay") ?? [];
          v = exam && questions.length ? JSON.stringify({ ...exam, maxAttempts: exam.maxAttempts ?? 0, questions }) : "";
          break;
        }
        case "select": {
          const allowed = f.options === "branches" ? validBranches : (f.options ?? []).map((o) => o.value);
          const s = str(row[f.key], 60);
          v = allowed.includes(s) ? s : f.required || f.allowNone ? "" : allowed[0] ?? "";
          break;
        }
      }
      if (f.required && isEmpty(v, f.type)) ok = false;
      item[f.key] = v;
    }
    if (!ok) continue;

    const labelValue = item[spec.labelField] as { en?: string } | string;
    const given = str(row.id, 80);
    // ids the editor makes up for new items are replaced by one based on the title
    let id = slugify((given.startsWith("new-") ? "" : given) || (typeof labelValue === "string" ? labelValue : labelValue?.en ?? "")) || `${spec.singular.replace(/\s+/g, "-")}-${out.length + 1}`;
    if (used.has(id)) {
      let n = 2;
      while (used.has(`${id}-${n}`)) n++;
      id = `${id}-${n}`;
    }
    used.add(id);
    item.id = id;
    out.push(item);
  }
  return out;
}
