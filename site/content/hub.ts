type Bi = { ar: string; en: string };

/**
 * Starting content for the knowledge hub and the events calendar.
 * Everything here can be changed in admin. Events come from Peak's own published workshops;
 * articles live in ./articles.ts.
 */

export { articles, type ArticleSeed } from "./articles";

export type EventSeed = {
  id: string;
  title: Bi;
  summary: Bi;
  month: string;
  day: string;
  time: Bi;
  mode: "online" | "in-person" | "hybrid";
  venue: Bi;
  branch: string;
  seats: string;
  priceEgp: string;
  link: string;
  image: string;
};

export const events: EventSeed[] = [
  {
    id: "performance-training-series-nov-2026",
    title: { en: "Performance Training Series", ar: "سلسلة التدريب على الأداء" },
    summary: {
      en: "Three workshops for coaches and performance specialists, from movement assessment to explosive power.",
      ar: "تلات ورش للمدربين وأخصائيي الأداء، من تقييم الحركة لحد القوة الانفجارية.",
    },
    month: "2026-11",
    day: "",
    time: { en: "Mid-November", ar: "منتصف نوفمبر" },
    mode: "hybrid",
    venue: { en: "Online and in person", ar: "أونلاين وحضوري" },
    branch: "academy",
    seats: "",
    priceEgp: "",
    link: "/courses/performance-training-series",
    image: "/photos/series.webp",
  },
  {
    id: "employee-development-ugd-2026",
    title: { en: "Employee development workshop: UGD", ar: "ورشة تطوير أداء الموظفين: UGD" },
    summary: { en: "An in-company workshop for UGD employees.", ar: "ورشة داخل الشركة لموظفي UGD." },
    month: "2026-09",
    day: "",
    time: { en: "", ar: "" },
    mode: "in-person",
    venue: { en: "UGD Company", ar: "شركة UGD" },
    branch: "corporate",
    seats: "",
    priceEgp: "",
    link: "https://www.instagram.com/reel/Dd6f_5URMNo/",
    image: "/photos/ugd.webp",
  },
  {
    id: "advanced-program-design-2026",
    title: { en: "Advanced Program Design", ar: "تصميم البرامج المتقدم" },
    summary: { en: "An online workshop on building an effective training program from scratch.", ar: "ورشة أونلاين عن بناء برنامج تدريب فعّال من الصفر." },
    month: "2026-04",
    day: "",
    time: { en: "", ar: "" },
    mode: "online",
    venue: { en: "Online", ar: "أونلاين" },
    branch: "academy",
    seats: "",
    priceEgp: "",
    link: "/courses/advanced-program-design",
    image: "/photos/program-design.webp",
  },
  {
    id: "science-behind-strength-2026",
    title: { en: "The Science Behind Strength Training", ar: "العلم وراء تدريب القوة" },
    summary: { en: "A free online workshop on how strength develops inside the body.", ar: "ورشة أونلاين مجانية عن إزاي القوة بتتطور جوه الجسم." },
    month: "2026-03",
    day: "",
    time: { en: "", ar: "" },
    mode: "online",
    venue: { en: "Online", ar: "أونلاين" },
    branch: "academy",
    seats: "",
    priceEgp: "0",
    link: "/courses/science-behind-strength",
    image: "/photos/strength-workshop.webp",
  },
];

