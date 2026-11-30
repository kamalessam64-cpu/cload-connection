/**
 * Default cover photos for Peak's three courses, used until the admin uploads a cover for a course.
 * Free-licensed photos from Pexels (pexels.com/license: free to use, credit appreciated, not required).
 */
export const COURSE_COVERS: Record<string, { image: string; alt: { en: string; ar: string }; credit: string; source: string }> = {
  "performance-training-series": {
    image: "/photos/web/sprint-start.webp",
    alt: { en: "Young sprinters drive out of the starting blocks on a red track", ar: "عدّاؤون شباب ينطلقون من مكعبات البداية على مضمار أحمر" },
    credit: "Photo: zheng liang, Pexels",
    source: "https://www.pexels.com/",
  },
  "advanced-program-design": {
    image: "/photos/web/course-program-design.webp",
    alt: { en: "A trainer explains a written training plan on a chalkboard to a client in a gym", ar: "مدرب يشرح خطة تدريب مكتوبة على سبورة لعميل في صالة رياضية" },
    credit: "Photo: Antoni Shkraba, Pexels",
    source: "https://www.pexels.com/photo/personal-trainer-explaining-an-exercise-plan-to-a-man-5878699/",
  },
  "science-behind-strength": {
    image: "/photos/web/course-strength-science.webp",
    alt: { en: "A trainer watches and guides a front squat with a loaded barbell", ar: "مدرب يتابع ويوجّه تمرين سكوات أمامي ببار محمّل بالأوزان" },
    credit: "Photo: Vitaly Gariev, Pexels",
    source: "https://www.pexels.com/photo/woman-performing-front-squat-in-gym-with-trainer-39219652/",
  },
};
