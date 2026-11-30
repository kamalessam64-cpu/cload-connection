type Bi = { ar: string; en: string };
type BiList = { ar: string[]; en: string[] };

export type Coach = {
  id: string;
  name: Bi;
  role: Bi;
  bio: Bi;
  photo: string;
  credentials: BiList;
};

// Credentials are copied from the coach's own published workshop poster.
// The role and bio sentences are Peak's wording, built only from those credentials.
export const team: Coach[] = [
  {
    id: "kamal",
    name: { ar: "كمال العزب", en: "Kamal El-Azab" },
    role: { ar: "المحاضر الرئيسي", en: "Lead instructor" },
    bio: {
      en: "Kamal teaches program design and leads Peak's workshops for coaches and companies. His work joins an MSc in kinesiology with hands-on experience: fitness management, strength and conditioning, and programmes for 300+ athletes. Founder of Peak Performers (2025).",
      ar: "يدرّس كمال تصميم البرامج ويقود ورش Peak للمدربين والشركات. يجمع عمله بين ماجستير علم الحركة وخبرة عملية في إدارة اللياقة والقوة والتكييف، ومع أكثر من 300 رياضي وبرنامج تأهيل.",
    },
    photo: "/photos/kamal-portrait.webp",
    credentials: {
      en: [
        "MSc Kinesiology, Alexandria University",
        "EXOS Performance Specialist (XPS)",
        "Certified Fitness Trainer (ISSA)",
        "CrossFit Level 1 Trainer",
        "Fitness Manager, UFC GYM (2023 to 2026)",
        "Head Coach, The Science Gym",
        "Instructor, NASM CPT course (2025)",
        "Instructor, INSEP Pro (2025)",
      ],
      ar: [
        "ماجستير علم الحركة (Kinesiology)، جامعة الإسكندرية",
        "EXOS Performance Specialist (XPS)",
        "مدرب لياقة معتمد (ISSA)",
        "مدرب CrossFit المستوى الأول",
        "مدير لياقة سابق في UFC Gym",
        "مدرب قوة وتكييف أول في The Science Gym",
        "NASM CPT (2025)",
        "INSEP Pro (2025)",
      ],
    },
  },
];
