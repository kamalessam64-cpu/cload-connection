export type Slug = "academy" | "facilities" | "corporate" | "coaching";
type Bi = { ar: string; en: string };

/** A real, dated piece of work taken from Peak's own public Instagram posts. */
export type Proof = { text: Bi; date: string; source: string; image?: string; imageAlt?: Bi };

export type Branch = {
  slug: Slug;
  title: Bi;
  summary: Bi;
  status: "live" | "coming-soon";
  /** a real photo for the home page card and the branch page */
  photo: string;
  photoAlt: Bi;
  proof: Proof[];
};

export const INSTAGRAM_URL = "https://www.instagram.com/peakperformers.co/";

export const branches: Branch[] = [
  {
    slug: "academy",
    title: { ar: "تعليم المدربين", en: "Coach Education" },
    summary: {
      ar: "كورسات وكورسات أونلاين للمدربين، ومواد تعليمية مشتركة، واختبارات أونلاين للمشتركين.",
      en: "Courses and online courses for coaches, shared teaching materials, and online exams for subscribers.",
    },
    status: "live",
    photo: "/photos/strength-workshop.webp",
    photoAlt: { ar: "مدرب من Peak يشرح في ورشة القوة", en: "A Peak coach teaching a strength workshop" },
    proof: [
      {
        text: {
          ar: "ورشة أونلاين مجانية للمدربين: العلم وراء تدريب القوة.",
          en: "Free online workshop for coaches: The Science Behind Strength Training.",
        },
        date: "2026-03",
        source: "https://www.instagram.com/p/DV7FH4CjGhc/",
      },
      {
        text: {
          ar: "ورشة تصميم البرامج: بناء برنامج فعّال من الصفر، والفرق بين الحجم والشدة، والحمل التدريجي.",
          en: "Program design workshop: building an effective program from scratch, volume versus intensity, and progressive overload.",
        },
        date: "2026-04",
        source: "https://www.instagram.com/p/DXKJYUODGje/",
        image: "/photos/program-design.webp",
        imageAlt: { ar: "إعلان ورشة تصميم البرامج المتقدمة", en: "Poster for the Advanced Program Design workshop" },
      },
      {
        text: {
          ar: "ورشة القوة بالعلم ضمن Performance Training Mini Course، في X7 Plus.",
          en: "Strength by Science workshop in the Performance Training Mini Course, at X7 Plus.",
        },
        date: "2026-10",
        source: "https://www.instagram.com/reel/DeJ8toIRv83/",
        image: "/photos/strength-workshop.webp",
        imageAlt: { ar: "مدرب يشرح أثناء ورشة القوة بالعلم", en: "A coach teaching during the Strength by Science workshop" },
      },
    ],
  },
  {
    slug: "facilities",
    title: { ar: "إدارة الصالات الرياضية", en: "Gym Management" },
    summary: {
      ar: "إدارة المنشآت الرياضية وشراكات التعاون.",
      en: "Facility management and collaboration partnerships.",
    },
    status: "live",
    photo: "/photos/web/facility-gym-floor.webp",
    photoAlt: { ar: "صالة رياضية منظمة ومضيئة بأجهزة الكارديو والقوة", en: "A bright, well-run gym floor with cardio and strength machines" },
    proof: [
      {
        text: {
          ar: "شراكة رسمية: Peak Performers تتولى إدارة العمليات في X7 Plus.",
          en: "Official partnership: Peak Performers manages operations at X7 Plus.",
        },
        date: "2026-05",
        source: "https://www.instagram.com/p/DYfHXJ3jGIm/",
        image: "/photos/x7plus.webp",
        imageAlt: { ar: "إعلان شراكة Peak Performers مع X7 Plus", en: "Announcement graphic: Peak Performers and X7 Plus" },
      },
    ],
  },
  {
    slug: "corporate",
    title: { ar: "لياقة الموظفين", en: "Corporate Wellness" },
    summary: {
      ar: "تطوير وتحسين أداء موظفي الشركات من خلال الرياضة والأنشطة.",
      en: "Developing and enhancing company employees through sport and activities.",
    },
    status: "live",
    photo: "/photos/ugd.webp",
    photoAlt: { ar: "كمال العزب يقدم ورشة لياقة للموظفين", en: "Kamal El-Azab running an employee wellness workshop" },
    proof: [
      {
        text: {
          ar: "ورشة تطوير أداء الموظفين في شركة المتحدة للغاز (UGD).",
          en: "Employee development workshop at UGD Company.",
        },
        date: "2026-09",
        source: "https://www.instagram.com/reel/Dd6f_5URMNo/",
        image: "/photos/ugd.webp",
        imageAlt: { ar: "كمال العزب يقدم ورشة للموظفين", en: "Kamal El-Azab presenting an employee workshop" },
      },
    ],
  },
  {
    slug: "coaching",
    title: { ar: "التدريب أونلاين", en: "Online Coaching" },
    summary: {
      ar: "برامج تدريب أونلاين وخطط تغذية.",
      en: "Online training programs and nutrition plans.",
    },
    status: "live",
    photo: "/photos/web/coach-client-plan.webp",
    photoAlt: { ar: "مدرب يراجع خطة مكتوبة مع متدربة", en: "A coach going through a written plan with a client" },
    proof: [],
  },
];

/** Names used before October 2026, so a site that never renamed a branch in admin picks up the new names. */
export const OLD_BRANCH_TITLES: Record<string, string[]> = {
  academy: ["Academy", "الأكاديمية"],
  facilities: ["Facilities", "المنشآت"],
  corporate: ["Corporate", "الشركات"],
};

/** Credit for the stock photo (Pexels licence: free to use, credit appreciated). */
export const BRANCH_PHOTO_CREDITS: Record<string, string> = {
  facilities: "Photo: Max Vakhtbovych, Pexels",
};

export function getBranch(slug: string): Branch | undefined {
  return branches.find((b) => b.slug === slug);
}
