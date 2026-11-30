/**
 * Starting content for the Facilities and Corporate branch pages. Editable in admin (Content > Branch pages).
 * Only claims Peak can stand behind today; the stories repeat what is already published on Instagram, and the
 * owner adds facts, numbers and testimonials in admin. Empty fields stay hidden on the page.
 */
const bi = (en: string, ar: string) => ({ en, ar });
const lines = (en: string[], ar: string[]) => ({ en, ar });

export const branchDetails = [
  {
    id: "facilities",
    branch: "facilities",
    form: "facility",
    heroTitle: bi("We run your training floor to one standard", "ندير منطقة التدريب في منشأتك بمعيار واحد"),
    heroBody: bi(
      "For gyms, clubs and academies that want a training operation built on sport science: the systems, the coaches and the day-to-day running.",
      "للصالات الرياضية والأندية والأكاديميات التي تريد تشغيلًا للتدريب مبنيًا على علوم الرياضة: الأنظمة والمدربون والإدارة اليومية.",
    ),
    cta: bi("Book a facility review", "احجز مراجعة لمنشأتك"),
    services: lines(
      [
        "Operations management: we run the day-to-day training operation, as we do at X7 Plus",
        "Coach education and hiring: your coaches trained to the Peak standard, and help choosing new ones",
        "Assessments and programming: member assessments and training systems your coaches can use every day",
      ],
      [
        "إدارة العمليات: نتولى التشغيل اليومي للتدريب، كما نفعل في X7 Plus",
        "تعليم المدربين واختيارهم: تدريب مدربيك على معيار Peak، والمساعدة في اختيار مدربين جدد",
        "التقييم والبرامج: تقييم الأعضاء وأنظمة تدريب يستخدمها مدربوك كل يوم",
      ],
    ),
    steps: lines(
      ["We visit and see how your floor runs today", "We send a written proposal for your facility", "We start together, with a clear plan", "We review progress with you every month"],
      ["نزور منشأتك ونرى كيف يعمل التدريب اليوم", "نرسل لك عرضًا مكتوبًا مناسبًا لمنشأتك", "نبدأ معًا بخطة واضحة", "نراجع التقدم معك كل شهر"],
    ),
    storyTitle: bi("Partnership: X7 Plus", "شراكة: X7 Plus"),
    story: bi("Peak Performers manages operations at X7 Plus, an official partnership announced in May 2026.", "تتولى Peak Performers إدارة العمليات في X7 Plus، في شراكة رسمية أُعلنت في مايو 2026."),
    storyImage: "/photos/x7plus.webp",
    storyImageAlt: bi("Announcement graphic: Peak Performers and X7 Plus", "إعلان شراكة Peak Performers مع X7 Plus"),
    storyLink: "https://www.instagram.com/p/DYfHXJ3jGIm/",
    quote: bi("", ""),
    quoteBy: "",
  },
  {
    id: "corporate",
    branch: "corporate",
    form: "corporate",
    heroTitle: bi("Healthier, more active teams", "فرق عمل أكثر صحة ونشاطًا"),
    heroBody: bi(
      "Workshops and training sessions that help employees move better, feel better and work better, delivered at your office or online.",
      "ورش عمل وحصص تدريب تساعد الموظفين على الحركة بشكل أفضل والشعور بتحسن والعمل بكفاءة أكبر، في مقر شركتك أو أونلاين.",
    ),
    cta: bi("Plan a session for your team", "خطط لحصة لفريقك"),
    services: lines(
      [
        "Workshops for employees: practical sessions at your office or online, like our workshop at UGD",
        "Group training: regular sessions for your team, led by a Peak coach",
        "Wellbeing programs: a few weeks of sessions built around your team's goals",
      ],
      [
        "ورش للموظفين: حصص عملية في مقر شركتك أو أونلاين، مثل ورشتنا في UGD",
        "تدريب جماعي: حصص منتظمة لفريقك يقودها مدرب من Peak",
        "برامج العافية: عدة أسابيع من الحصص مبنية على أهداف فريقك",
      ],
    ),
    steps: lines(
      ["A short call about your team and goals", "A plan that fits your team size and schedule", "Sessions at your office or online", "We follow up with you on next steps"],
      ["مكالمة قصيرة عن فريقك وأهدافه", "خطة تناسب حجم فريقك ومواعيده", "حصص في مقر الشركة أو أونلاين", "نتابع معك الخطوات التالية"],
    ),
    storyTitle: bi("Workshop: UGD Company", "ورشة: شركة UGD"),
    story: bi("An employee development workshop delivered at UGD Company in September 2026.", "ورشة لتطوير أداء الموظفين قُدّمت في شركة UGD في سبتمبر 2026."),
    storyImage: "/photos/ugd.webp",
    storyImageAlt: bi("Kamal El-Azab presenting an employee workshop", "كمال العزب يقدم ورشة للموظفين"),
    storyLink: "https://www.instagram.com/reel/Dd6f_5URMNo/",
    quote: bi("", ""),
    quoteBy: "",
  },
];
