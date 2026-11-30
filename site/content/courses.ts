type Bi = { ar: string; en: string };
type BiList = { ar: string[]; en: string[] };

export type CourseFormat = "online" | "in-person" | "hybrid";

export type Module = { title: Bi; items: BiList };

export type Course = {
  /** Present when the course comes from the database. */
  id?: number;
  coverUrl?: string;
  lessonCount?: number;
  published?: boolean;
  slug: string;
  kind: "series" | "workshop";
  free: boolean;
  format: CourseFormat[];
  certificate: boolean;
  /** enrolling: a dated run is open. waitlist: last run is finished, ask for the next one. */
  status: "enrolling" | "waitlist";
  next?: Bi;
  lastHeld?: string;
  priceEgp?: number;
  /** Whole percent off the base price, 1 to 99. */
  discountPercent?: number;
  /** Last day of the discount, YYYY-MM-DD. Empty means it runs until removed. */
  discountEnds?: string;
  title: Bi;
  summary: Bi;
  audience: Bi;
  modules: Module[];
  source: string;
};

// All course facts come from Peak's own public Instagram posts and workshop posters.
// The base price is the one printed on the Performance Training Series poster.
export const courses: Course[] = [
  {
    slug: "performance-training-series",
    kind: "series",
    free: false,
    format: ["online", "in-person", "hybrid"],
    certificate: true,
    status: "waitlist",
    lastHeld: "2026-10",
    priceEgp: 3600,
    // early bird agreed by the owner on 2026-10-29: 15% off (3,060 EGP); the end date is set in admin
    discountPercent: 15,
    title: { ar: "سلسلة التدريب على الأداء", en: "Performance Training Series" },
    summary: {
      ar: "ثلاث ورش للمدربين وأخصائيي الأداء الرياضي: من تقييم الحركة إلى القدرة الانفجارية.",
      en: "Three workshops for coaches and performance specialists, from movement assessment to explosive power.",
    },
    audience: { ar: "المدربون وأخصائيو الأداء الرياضي", en: "Coaches and performance specialists" },
    modules: [
      {
        title: { ar: "إدارة الحمل", en: "Load Management" },
        items: {
          en: ["Posture and movement assessment", "Corrective exercise programming", "Training-load monitoring and injury-risk reduction"],
          ar: ["تقييم الوضعية والحركة", "برمجة تمارين التصحيح", "متابعة حمل التدريب وتقليل خطر الإصابة"],
        },
      },
      {
        title: { ar: "القوة بالعلم", en: "Strength by Science" },
        items: {
          en: ["Force-velocity profiling", "Progressive overload and RPE", "Practical strength-program design"],
          ar: ["تحليل العلاقة بين القوة والسرعة", "الحمل التدريجي ومقياس الجهد RPE", "تصميم برنامج قوة عملي"],
        },
      },
      {
        title: { ar: "البليومترك والقدرة الانفجارية", en: "Plyometrics and Explosive Power" },
        items: {
          en: ["Jump and landing mechanics", "Power development and exercise selection", "Safe progressions for explosive performance"],
          ar: ["ميكانيكا القفز والهبوط", "تطوير القدرة واختيار التمارين", "تدرجات آمنة للأداء الانفجاري"],
        },
      },
    ],
    source: "https://www.instagram.com/p/DePbpeaja2i/",
  },
  {
    slug: "advanced-program-design",
    kind: "workshop",
    // the recording is free; lessons and the exam come from content/recorded-courses.ts
    free: true,
    format: ["online"],
    certificate: true,
    status: "waitlist",
    lastHeld: "2026-04",
    title: { ar: "تصميم البرامج المتقدم", en: "Advanced Program Design" },
    summary: {
      ar: "ورشة أونلاين لبناء برنامج تدريب فعّال من الصفر.",
      en: "An online workshop on building an effective training program from scratch.",
    },
    audience: { ar: "المدربون", en: "Coaches" },
    modules: [
      {
        title: { ar: "محاور الورشة", en: "Topics covered" },
        items: {
          en: [
            "Periodization essentials",
            "Exercise selection strategies",
            "Progressive overload techniques",
            "Programming for hypertrophy and strength",
            "Injury prevention and rehab strategies",
          ],
          ar: [
            "أساسيات التدرج الدوري (Periodization)",
            "استراتيجيات اختيار التمارين",
            "تقنيات الحمل التدريجي",
            "برمجة التضخيم والقوة",
            "الوقاية من الإصابات واستراتيجيات التأهيل",
          ],
        },
      },
    ],
    source: "https://www.instagram.com/p/DXKJYUODGje/",
  },
  {
    slug: "science-behind-strength",
    kind: "workshop",
    free: true,
    format: ["online"],
    certificate: true,
    status: "waitlist",
    lastHeld: "2026-03",
    title: { ar: "العلم وراء تدريب القوة", en: "The Science Behind Strength Training" },
    summary: {
      ar: "ورشة أونلاين مجانية تشرح كيف تتكوّن القوة داخل الجسم.",
      en: "A free online workshop on how strength develops inside the body.",
    },
    audience: { ar: "المدربون والمدربون الشخصيون", en: "Coaches and trainers" },
    modules: [
      {
        title: { ar: "محاور الورشة", en: "Topics covered" },
        items: {
          en: [
            "What strength really is",
            "Physiological factors behind strength development",
            "Types of muscle fibers",
            "Types of strength and how to train them",
            "Example of strength program design",
          ],
          ar: [
            "ما هي القوة فعلًا",
            "العوامل الفسيولوجية وراء تطوير القوة",
            "أنواع الألياف العضلية",
            "أنواع القوة وكيف تُدرَّب",
            "مثال على تصميم برنامج قوة",
          ],
        },
      },
    ],
    source: "https://www.instagram.com/p/DV7FH4CjGhc/",
  },
];

export function getCourse(slug: string): Course | undefined {
  return courses.find((c) => c.slug === slug);
}
