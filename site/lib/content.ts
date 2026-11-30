import { DEFAULT_PHOTOS, defaultItems, sanitizeItems, type CollectionName, type Item, type PhotoPage } from "./collections";
import { getCollectionJson } from "./repo";
import { BRANCH_PHOTO_CREDITS, OLD_BRANCH_TITLES, branches as seedBranches } from "@/content/branches";

type Bi = { ar: string; en: string };

/** The admin's saved list, or the starting content when nothing has been saved yet. */
export async function getItems(name: CollectionName): Promise<Item[]> {
  try {
    const saved = await getCollectionJson(name);
    // starting content is checked too, so work for a removed branch disappears either way
    const branchIds = name === "branches" ? undefined : (await getItems("branches")).map((b) => b.id);
    return sanitizeItems(name, saved ?? defaultItems(name), branchIds);
  } catch {
    return defaultItems(name);
  }
}

export type WorkItem = { id: string; branch: string; text: Bi; date: string; source: string; image: string; imageAlt: Bi };
export type BranchView = { slug: string; title: Bi; summary: Bi; status: "live" | "coming-soon"; photo: string; photoAlt: Bi; photoCredit?: string; proof: WorkItem[] };
export type CoachView = { id: string; name: Bi; role: Bi; bio: Bi; photo: string; credentials: { ar: string[]; en: string[] } };
export type ScienceView = { id: string; principle: Bi; mechanism: Bi; citation: string; url: string };
export type ReferenceView = { id: string; short: string; name: Bi; url: string };

export async function getWork(): Promise<WorkItem[]> {
  return (await getItems("work")) as unknown as WorkItem[];
}

export async function getBranches(): Promise<BranchView[]> {
  const [branches, work] = await Promise.all([getItems("branches"), getWork()]);
  return branches.map((b) => {
    const seed = seedBranches.find((x) => x.slug === b.id);
    const saved = b.title as Bi;
    // a branch still carrying its old built-in name gets the new one; names typed in admin stay
    const renamed = seed && OLD_BRANCH_TITLES[b.id]?.includes(saved.en) ? { en: seed.title.en, ar: OLD_BRANCH_TITLES[b.id].includes(saved.ar) ? seed.title.ar : saved.ar } : saved;
    const uploaded = typeof b.photo === "string" && b.photo ? b.photo : "";
    return {
      slug: b.id,
      title: renamed,
      summary: b.summary as Bi,
      status: b.status === "live" ? "live" : "coming-soon",
      photo: uploaded || seed?.photo || "",
      photoAlt: uploaded ? { en: "", ar: "" } : (seed?.photoAlt ?? { en: "", ar: "" }),
      photoCredit: uploaded ? undefined : BRANCH_PHOTO_CREDITS[b.id],
      proof: work.filter((w) => w.branch === b.id),
    };
  });
}

export async function getBranchView(slug: string): Promise<BranchView | undefined> {
  return (await getBranches()).find((b) => b.slug === slug);
}

export async function getTeam(): Promise<CoachView[]> {
  return (await getItems("team")) as unknown as CoachView[];
}

/** Sources without a citation are drafts: visible while editing locally, hidden on the live site. */
export async function getScience(isProduction: boolean): Promise<ScienceView[]> {
  const all = (await getItems("science")) as unknown as ScienceView[];
  return isProduction ? all.filter((s) => s.citation) : all;
}

export async function getReferences(): Promise<ReferenceView[]> {
  return (await getItems("references")) as unknown as ReferenceView[];
}

// ---------- knowledge hub, events and membership ----------

export type ArticleView = {
  id: string;
  kind: "article" | "video" | "download";
  topic: string;
  title: Bi;
  summary: Bi;
  body: Bi;
  image: string;
  imageAlt: Bi;
  imageCredit: string;
  imageCreditUrl: string;
  link: string;
  file: string;
  author: string;
  date: string;
  /** Exam JSON, or empty when the article has no exam. */
  exam: string;
};

export type EventView = {
  id: string;
  title: Bi;
  summary: Bi;
  month: string;
  day?: number;
  time: Bi;
  mode: "online" | "in-person" | "hybrid";
  venue: Bi;
  branch: string;
  seats?: number;
  priceEgp?: number;
  link: string;
  image: string;
};


const optNum = (v: unknown) => (v === "" || v === undefined || v === null ? undefined : Number(v));

/** Newest first. */
export async function getArticles(): Promise<ArticleView[]> {
  const all = (await getItems("articles")) as unknown as ArticleView[];
  return [...all].sort((a, b) => b.date.localeCompare(a.date));
}

export async function getArticle(id: string): Promise<ArticleView | undefined> {
  return (await getArticles()).find((a) => a.id === id);
}

/** An event is past once its month (or its exact day, when set) is before today. */
export function isPastEvent(e: { month: string; day?: number }, today = new Date().toISOString().slice(0, 10)): boolean {
  const month = today.slice(0, 7);
  if (e.month !== month) return e.month < month;
  return e.day !== undefined && e.day < Number(today.slice(8, 10));
}

export async function getEvents(): Promise<EventView[]> {
  const raw = await getItems("events");
  const list = raw.map((e) => ({ ...e, day: optNum(e.day), seats: optNum(e.seats), priceEgp: optNum(e.priceEgp) })) as unknown as EventView[];
  const key = (e: EventView) => `${e.month}-${String(e.day ?? 0).padStart(2, "0")}`;
  return list.sort((a, b) => key(a).localeCompare(key(b)));
}

export async function getEvent(id: string): Promise<EventView | undefined> {
  return (await getEvents()).find((e) => e.id === id);
}


export type PhotoView = { image: string; alt: Bi; credit: string; creditUrl: string; video?: string };

/** The photo for the top of a page: the admin's choice, or Peak's own. */
export async function getPagePhoto(page: PhotoPage): Promise<PhotoView> {
  const found = (await getItems("photos")).find((p) => p.page === page && (p.image || p.video));
  const video = found?.video ? String(found.video) : undefined;
  if (found?.image) return { image: String(found.image), alt: found.alt as Bi, credit: String(found.credit ?? ""), creditUrl: String(found.creditUrl ?? ""), video };
  return { ...DEFAULT_PHOTOS[page], video };
}

// ---------- careers ----------

export type JobView = {
  id: string;
  title: Bi;
  open: boolean;
  branch: string;
  type: "full-time" | "part-time" | "freelance" | "internship";
  location: Bi;
  summary: Bi;
  duties: { ar: string[]; en: string[] };
  requirements: { ar: string[]; en: string[] };
  closes: string;
};

/** Roles that are open and not past their closing day. */
export async function getOpenJobs(today = new Date().toISOString().slice(0, 10)): Promise<JobView[]> {
  const all = (await getItems("jobs")) as unknown as JobView[];
  return all.filter((j) => j.open && (!j.closes || j.closes >= today));
}

export async function getOpenJob(id: string): Promise<JobView | undefined> {
  return (await getOpenJobs()).find((j) => j.id === id);
}

// ---------- coaching packages ----------

export type PackageView = {
  id: string;
  title: Bi;
  open: boolean;
  featured: boolean;
  summary: Bi;
  includes: { ar: string[]; en: string[] };
  priceEgp?: number;
  period: "month" | "3-months" | "6-months" | "once";
  discountPercent?: number;
  discountEnds: string;
};

/** Packages the admin chose to show, in the admin's order. */
export async function getPackages(): Promise<PackageView[]> {
  const raw = (await getItems("packages")) as unknown as (PackageView & { priceEgp?: unknown; discountPercent?: unknown })[];
  return raw.filter((p) => p.open).map((p) => ({ ...p, priceEgp: optNum(p.priceEgp), discountPercent: optNum(p.discountPercent) }));
}

// ---------- coaching questions ----------

export type FaqView = { id: string; question: Bi; answer: Bi };

/** Questions with an answer; one without an answer stays hidden until the admin writes it. */
export async function getFaq(lang: "ar" | "en"): Promise<FaqView[]> {
  return ((await getItems("faq")) as unknown as FaqView[]).filter((q) => q.answer?.[lang]?.trim());
}

// ---------- branch pages ----------

export type BranchDetailView = {
  id: string;
  branch: string;
  form: "facility" | "corporate" | "general";
  heroTitle: Bi;
  heroBody: Bi;
  cta: Bi;
  services: { ar: string[]; en: string[] };
  steps: { ar: string[]; en: string[] };
  storyTitle: Bi;
  story: Bi;
  storyImage: string;
  storyImageAlt: Bi;
  storyLink: string;
  quote: Bi;
  quoteBy: string;
};

/** The admin's details for a branch page, if any. */
export async function getBranchDetail(slug: string): Promise<BranchDetailView | undefined> {
  return ((await getItems("branchPages")) as unknown as BranchDetailView[]).find((d) => d.branch === slug);
}

// ---------- testimonials and partners ----------

export type TestimonialView = { id: string; quote: Bi; name: string; role: Bi; organization: string; branch: string; photo: string; approved: boolean };
export type PartnerView = { id: string; name: string; logo: string; url: string; branch: string; approved: boolean };

/** Only entries the admin has marked as published with permission. Pass a branch to get that branch's only. */
export async function getTestimonials(branch?: string): Promise<TestimonialView[]> {
  return ((await getItems("testimonials")) as unknown as TestimonialView[]).filter((x) => x.approved && (!branch || x.branch === branch));
}
export async function getPartners(branch?: string): Promise<PartnerView[]> {
  return ((await getItems("partners")) as unknown as PartnerView[]).filter((x) => x.approved && x.logo && (!branch || x.branch === branch));
}
