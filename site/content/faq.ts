/**
 * Starting questions for the Online Coaching page. Answers describe how the site really works.
 * Payment and cancelling are left empty on purpose: the owner writes them in admin (Content > Coaching questions).
 */
export const faq = [
  {
    id: "privacy",
    question: { en: "Who can see my photos and data?", ar: "من يمكنه رؤية صوري وبياناتي؟" },
    answer: {
      en: "Only you and your coach, plus Peak's admin when needed to run the service. Progress photos are stored privately, are never shown publicly, and you can delete any of them at any time.",
      ar: "أنت ومدربك فقط، بالإضافة إلى مسؤول Peak عند الحاجة لتشغيل الخدمة. تُحفظ صور التقدم بشكل خاص ولا تُعرض للعامة أبدًا، ويمكنك حذف أي صورة منها في أي وقت.",
    },
  },
  {
    id: "no-gym",
    question: { en: "Do I need a gym?", ar: "هل أحتاج إلى صالة رياضية؟" },
    answer: {
      en: "No. In the starting questions you choose what you have: a full gym, dumbbells at home, resistance bands or body weight only. Your coach writes the program for that equipment.",
      ar: "لا. في أسئلة البداية تختار ما لديك: صالة كاملة أو دمبلز في المنزل أو أحبال مقاومة أو وزن الجسم فقط، ويكتب مدربك البرنامج بما يناسب هذه الأدوات.",
    },
  },
  { id: "payment", question: { en: "How do I pay?", ar: "كيف أدفع؟" }, answer: { en: "", ar: "" } },
  { id: "cancel", question: { en: "Can I stop or cancel?", ar: "هل يمكنني الإيقاف أو الإلغاء؟" }, answer: { en: "", ar: "" } },
];
