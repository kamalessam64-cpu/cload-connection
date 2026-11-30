type Bi = { ar: string; en: string };

export type RecordedLesson = { title: Bi; start: number; end: number; notes: Bi; required?: boolean };
export type RecordedModule = { title: Bi; description: Bi; lessons: RecordedLesson[] };
export type RecordedCourse = {
  slug: string;
  videoId: string;
  summary: Bi;
  audience: Bi;
  outline: { title: Bi; items: { ar: string[]; en: string[] } }[];
  modules: RecordedModule[];
  /** the questions and answers are encrypted in recorded-exams.enc.ts */
  exam: { title: Bi; intro: Bi };
};

const q = (ar: string, en: string): Bi => ({ ar, en });
const notes = (ar: string[], en: string[]): Bi => ({ ar: ar.map((x) => `- ${x}`).join("\n"), en: en.map((x) => `- ${x}`).join("\n") });

/**
 * The recordings of Peak's two free online workshops (with the Sports Science Association), split into
 * sections by the chapters on YouTube. Each section plays only its own part of the video. Notes and exam
 * questions come from what is said in the recording.
 */
export const RECORDED_COURSES: RecordedCourse[] = [
  {
    slug: "advanced-program-design",
    videoId: "7m4LZr5iZy4",
    summary: q(
      "تسجيل ورشة أونلاين مع كوتش كمال العزب، مؤسس Peak Performers: كيف تنتقل من التمرين العشوائي إلى نظام واضح لتصميم البرامج، من تقييم المتدرب حتى بناء الحصة التدريبية خطوة بخطوة. بالتعاون مع جمعية علوم الرياضة.",
      "Recording of an online workshop with Coach Kamal El-Azab, founder of Peak Performers: how to move from random workouts to a clear program design system, from assessing the client to building the session step by step. With the Sports Science Association.",
    ),
    audience: q("المدربون والمدربون الشخصيون", "Coaches and personal trainers"),
    outline: [
      {
        title: q("ما ستتعلمه", "What you will learn"),
        items: {
          ar: [
            "لماذا تفشل أغلب البرامج التدريبية، والدائرة الذهبية: لماذا، كيف، ماذا",
            "خطوات التصميم: التقييم، والهدف SMART، واختيار المرحلة",
            "هرم OPT وأنواع الـ Periodization",
            "متغيرات التدريب، والشدة مقابل الحجم، والتخطيط على مدار الموسم",
            "الحمل التدريجي واختيار التمارين بأنماط الحركة",
            "بناء حصة تدريبية كاملة من الصفر",
          ],
          en: [
            "Why most programs fail, and the Golden Circle: why, how, what",
            "Design steps: assessment, a SMART goal and choosing the phase",
            "The OPT pyramid and the types of periodization",
            "Training variables, intensity versus volume, and planning across a season",
            "Progressive overload and choosing exercises by movement pattern",
            "Building a full session from scratch",
          ],
        },
      },
    ],
    modules: [
      {
        title: q("الأساس: من التمرين العشوائي إلى نظام", "Foundations: from random workouts to a system"),
        description: q("لماذا لا يوجد برنامج واحد هو الأفضل، والدائرة الذهبية، وخطوات تصميم أي برنامج.", "Why no single program is best, the Golden Circle, and the steps for designing any program."),
        lessons: [
          {
            title: q("لماذا تفشل البرامج التدريبية؟", "Why training programs fail"),
            start: 0,
            end: 177,
            notes: notes(
              ["لا يوجد برنامج تدريبي هو الأفضل دائمًا؛ المهم هو النظام والهدف من وراء التقسيمة (Upper/Lower أو Push/Pull/Legs أو غيرها).", "أشهر أربعة أسباب لفشل البرامج: تمارين عشوائية غير مرتبطة بهدف، وغياب التدرج، وعدم عمل تقييم وتحليل احتياجات، ونسخ برامج الآخرين."],
              ["No training program is always the best; what matters is the system and the goal behind the split (upper/lower, push/pull/legs or any other).", "The four most common reasons programs fail: random exercises not tied to a goal, no progression, no assessment or needs analysis, and copying other people's programs."],
            ),
          },
          {
            title: q("الدائرة الذهبية: لماذا، كيف، ماذا", "The Golden Circle: why, how, what"),
            start: 177,
            end: 464,
            notes: notes(
              ["ابدأ بـ لماذا: الهدف (خسارة دهون، بناء عضلات، تأهيل، أداء رياضي، صحة عامة).", "ثم كيف: الطريقة (تضخيم، حمل تدريجي، تكييف بدني، تمارين تصحيحية).", "ثم ماذا: الأدوات، أي التمارين والعدات والشدة وفترات الراحة.", "التسلسل: تقييم ثم اختيار المرحلة ثم متغيرات التدريب ثم تصميم الحصة، فيظهر هيكل البرنامج بوضوح."],
              ["Start with why: the goal (fat loss, muscle gain, rehab, athletic performance, general health).", "Then how: the method (hypertrophy, progressive overload, conditioning, corrective work).", "Then what: the tools, meaning the exercises, reps, intensity and rest.", "The order: assessment, then choosing the phase, then training variables, then designing the session, and the program structure becomes clear."],
            ),
          },
          {
            title: q("خطوات تصميم البرنامج", "The steps of program design"),
            start: 464,
            end: 619,
            notes: notes(
              ["في التقييم اجمع أكبر قدر من المعلومات: التاريخ المرضي، والأهداف، والتاريخ التدريبي والانقطاع، والأرقام السابقة، ووقت التمرين، وعدد الأيام المتاحة.", "الهدف يكون SMART: محدد، وقابل للقياس، وقابل للتحقيق، وفي إطار زمني (مثلًا خسارة 20 كيلو خلال 6 إلى 8 شهور).", "المرحلة لازم تناسب الهدف، وبعدها تُحدَّد متغيرات التدريب ثم تُبنى الحصة."],
              ["In the assessment gather as much as you can: medical history, goals, training history and breaks, previous numbers, training time and days available.", "The goal is SMART: specific, measurable, achievable and time-bound (for example losing 20 kg in 6 to 8 months).", "The phase must suit the goal; then the training variables are set and the session is built."],
            ),
          },
        ],
      },
      {
        title: q("المراحل والتخطيط الزمني", "Phases and periodization"),
        description: q("مراحل هرم OPT، وكيف يربطها الـ Periodization على جدول زمني، وأنواعه الثلاثة.", "The phases of the OPT pyramid, how periodization links them on a timeline, and its three types."),
        lessons: [
          {
            title: q("هرم OPT ومراحل التدريب", "The OPT pyramid and training phases"),
            start: 619,
            end: 754,
            notes: notes(
              ["الثبات (Stabilization): بناء القاعدة، تحمل عام، أنماط حركية، ثبات الجذع، ومرونة المفاصل.", "تحمل القوة، ثم التضخيم (Hypertrophy) لزيادة حجم العضلة أي سعتها لإنتاج القوة.", "ثم القوة القصوى، ثم الباور: نفس الحركات بأسرع وقت، أي إضافة عنصر الوقت إلى القوة."],
              ["Stabilization: building the base, general endurance, movement patterns, core stability and joint mobility.", "Strength endurance, then hypertrophy to grow the muscle, meaning its capacity to produce force.", "Then maximal strength, then power: the same movements as fast as possible, adding time to force."],
            ),
          },
          {
            title: q("الـ Periodization وأنواعه", "Periodization and its types"),
            start: 754,
            end: 910,
            notes: notes(
              ["الـ Periodization يجمع المراحل على جدول زمني ليتدرج الحمل من مرحلة لأخرى؛ بدونه يحدث ثبات في المستوى (Plateau) ويزيد احتمال الإصابة.", "Linear: الشدة تزيد والحجم يقل في علاقة عكسية.", "Undulating: العمل على أكثر من عنصر في نفس الفترة (مثل القوة والسرعة والباور).", "Block: عنصر واحد في كل فترة، وعند الانتهاء منه ننتقل للعنصر التالي."],
              ["Periodization places the phases on a timeline so the load progresses from one to the next; without it you hit a plateau and injury risk rises.", "Linear: intensity rises while volume falls, an inverse relationship.", "Undulating: training several qualities in the same period (such as strength, speed and power).", "Block: one quality per block, then on to the next."],
            ),
          },
        ],
      },
      {
        title: q("متغيرات التدريب والحمل", "Training variables and load"),
        description: q("الحجم والشدة والراحة والإيقاع والتكرار، ودليل الشدات والعدات، والتخطيط على مدار موسم الرياضي، والحمل التدريجي.", "Volume, intensity, rest, tempo and frequency, the intensity and rep guide, planning across an athlete's season, and progressive overload."),
        lessons: [
          {
            title: q("متغيرات التدريب", "Training variables"),
            start: 910,
            end: 1188,
            notes: notes(
              ["المتغيرات: الحجم، والشدة (الوزن أو السرعة)، والراحة (تقليلها يرفع الشدة)، والإيقاع Tempo (مثلًا نزول 3 وثبات 1 وصعود 2)، والتكرار الأسبوعي حسب الأيام المتاحة.", "الشدة والحجم علاقة عكسية؛ لا ترفعهما معًا دون أن تسمح المرحلة بذلك.", "مثال: التضخيم 4 مجموعات × 10 عدات = 40 عدة عند حوالي 75%، والقوة 5 × 3 عند 85 إلى 100%. رفع العدات مع شدة القوة يزيد خطر الإصابة."],
              ["The variables: volume, intensity (load or speed), rest (shorter rest raises intensity), tempo (for example 3 down, 1 hold, 2 up) and weekly frequency based on the days available.", "Intensity and volume are inverse; do not raise both unless the phase allows it.", "Example: hypertrophy 4 sets × 10 reps = 40 reps at about 75%, strength 5 × 3 at 85 to 100%. More reps at strength intensity raises injury risk."],
            ),
          },
          {
            title: q("الحجم مقابل الشدة: دليل برامج القوة", "Volume versus intensity: the strength programming guide"),
            start: 1188,
            end: 1318,
            notes: notes(
              ["تحمل القوة: 50 إلى 70%، من 12 إلى 25 عدة.", "التضخيم: 67 إلى 85%، من 6 إلى 12 عدة.", "القوة: 75 إلى 85%، من 6 إلى 8 عدات.", "القوة القصوى: 85 إلى 100%، من 1 إلى 5 عدات.", "الباور: 30 إلى 70% حسب الميل للقوة أو للسرعة على منحنى القوة والسرعة، بعدات قليلة لحماية الجهاز العصبي."],
              ["Strength endurance: 50 to 70%, 12 to 25 reps.", "Hypertrophy: 67 to 85%, 6 to 12 reps.", "Strength: 75 to 85%, 6 to 8 reps.", "Maximal strength: 85 to 100%, 1 to 5 reps.", "Power: 30 to 70% depending on leaning toward force or speed on the force-velocity curve, with few reps to protect the nervous system."],
            ),
          },
          {
            title: q("برنامج القوة للرياضيين حسب الموسم", "Strength programming across an athlete's season"),
            start: 1318,
            end: 1510,
            notes: notes(
              ["الإعداد العام (Off-season): 3 إلى 4 أيام، شدة متوسطة إلى عالية وحجم عالٍ، لرفع السعة وإصلاح الأنماط الحركية.", "ما قبل المنافسة (Pre-season): يومان إلى 3، شدة متوسطة إلى عالية مع إضافة الباور، وحجم متوسط.", "المنافسات (In-season): يوم إلى يومين، شدة عالية وحجم قليل جدًا، للحفاظ على ما بُني وإبقاء الجهاز العصبي نشطًا.", "الانتقال (Transition): حوالي يومين للتعافي بشدة وحجم قليلين جدًا."],
              ["Off-season: 3 to 4 days, moderate to heavy intensity and high volume, to raise capacity and fix movement patterns.", "Pre-season: 2 to 3 days, moderate to high intensity with power added, and moderate volume.", "In-season: 1 to 2 days, high intensity and very low volume, to keep what was built and keep the nervous system sharp.", "Transition: about 2 days of recovery with very low intensity and volume."],
            ),
          },
          {
            title: q("الحمل التدريجي", "Progressive overload"),
            start: 1510,
            end: 1602,
            notes: notes(
              ["بدون حمل تدريجي لا يوجد تطور بين المراحل.", "طرقه: زيادة الوزن أو العدات أو المجموعات، تحسين أداء الحركة، تقليل الوقت أو الراحة، أو زيادة صعوبة الحركة (سكوات بوزن الجسم ثم باك سكوات ثم أوفرهيد سكوات).", "يمكن استخدام طريقة واحدة أو الجمع بين طريقتين."],
              ["Without progressive overload there is no progress between phases.", "Ways to apply it: more load, reps or sets, better technique, less time or rest, or a harder movement (bodyweight squat, then back squat, then overhead squat).", "Use one method or combine two."],
            ),
          },
        ],
      },
      {
        title: q("اختيار التمارين", "Choosing exercises"),
        description: q("كيف تُختار التمارين بالهدف والمرحلة وأنماط الحركة، والفرق بين التضخيم والقوة، وترجمة كل ذلك إلى برنامج.", "Choosing exercises by goal, phase and movement pattern, hypertrophy versus strength, and turning it all into a program."),
        lessons: [
          {
            title: q("كيف نختار التمارين؟", "How to choose exercises"),
            start: 1602,
            end: 1699,
            notes: notes(
              ["أغلب المدربين يكتفون بزيادة الوزن أو المجموعات، والأصح استخدام باقي المتغيرات أيضًا.", "اختيار التمارين ليس عشوائيًا: الهدف يحدد المرحلة، ثم النمط الحركي، ثم صعوبة الأداء المناسبة للمرحلة."],
              ["Most coaches only add load or sets; the better way also uses the other variables.", "Exercise choice is not random: the goal sets the phase, then the movement pattern, then the difficulty that suits the phase."],
            ),
          },
          {
            title: q("أنماط الحركة", "Movement patterns"),
            start: 1699,
            end: 1907,
            notes: notes(
              ["السكوات، والانحناء من الحوض (Hinge) لقوة الجذع واستخدام مفصل الحوض، والرجل الواحدة (مشي، جري، سلالم).", "الدفع: أفقي (بنش برس) ورأسي لأعلى (شولدر برس) أو لأسفل.", "السحب: أفقي (التجديف)، ورأسي لأعلى (Upright row أو High pull)، ورأسي لأسفل (Lat pulldown أو العقلة).", "الجذع: للثبات ولنقل القوة وتعظيمها؛ رمي حجر مع لف الجذع يذهب أبعد من الرمي بالذراع فقط."],
              ["Squat, hip hinge for core strength and using the hip, and single leg (walking, running, stairs).", "Push: horizontal (bench press) and vertical up (shoulder press) or down.", "Pull: horizontal (rows), vertical up (upright row or high pull) and vertical down (lat pulldown or pull-up).", "Core: for stability and for transferring and maximizing force; a stone thrown with a trunk turn goes farther than one thrown with the arm alone."],
            ),
          },
          {
            title: q("الضخامة مقابل القوة", "Hypertrophy versus strength"),
            start: 1907,
            end: 2223,
            notes: notes(
              ["التضخيم: حجم عالٍ وراحة قصيرة. القوة: شدة عالية وراحة أطول حتى تتعافى أنظمة الطاقة.", "حافظ على الجسم بالمرونة والثبات وتمارين تعديل القوام؛ الأداء لازم يكون تحت السيطرة.", "مثال: هدف بناء عضلات، 3 أيام، Upper/Lower/Full body، ستة تمارين من 3 إلى 4 مجموعات، من 6 إلى 12 عدة عند 65 إلى 85%، ثم زيادة الحمل بعد حدوث التكيف."],
              ["Hypertrophy: high volume and short rest. Strength: high intensity and longer rest so the energy systems recover.", "Look after the body with mobility, stability and corrective work for posture; performance must stay controlled.", "Example: muscle gain, 3 days, upper/lower/full body, six exercises of 3 to 4 sets, 6 to 12 reps at 65 to 85%, then add load once the body adapts."],
            ),
          },
        ],
      },
      {
        title: q("التطبيق: من الصفر إلى حصة كاملة", "Applying it: from zero to a full session"),
        description: q("حالة مبتدئ هدفه خسارة الدهون، ونموذج الحصة التدريبية، وبناء الإحماء والقوة والتكييف، وأخطاء البرامج الشائعة.", "A beginner fat-loss case, a session template, building the warm-up, strength and conditioning, and the common program mistakes."),
        lessons: [
          {
            title: q("حالة تطبيقية: مبتدئ هدفه خسارة الدهون", "Case study: a beginner who wants to lose fat"),
            start: 2223,
            end: 2349,
            notes: notes(
              ["مثال: طوله 170 سم ووزنه 110 كيلو ولم يتمرن من قبل؛ الهدف حوالي 25 إلى 30 كيلو على مدار سنة، لا في أقصر وقت.", "المبتدئ يبدأ ببناء ذاكرة حركية سليمة بالأنماط الستة.", "يعمل في المرحلتين الأولى والثانية (الثبات وتحمل القوة) حتى يصل لمستوى متوسط، ثم يتغير الهدف المرحلي."],
              ["Example: 170 cm, 110 kg, never trained; the aim is about 25 to 30 kg over a year, not as fast as possible.", "A beginner starts by building sound motor memory with the six patterns.", "He works in phases one and two (stabilization and strength endurance) until he reaches intermediate, then the phase goal changes."],
            ),
          },
          {
            title: q("نموذج هيكل الحصة التدريبية", "The session template"),
            start: 2349,
            end: 2405,
            notes: notes(
              ["رأس الحصة: اسم المدرب والتاريخ واسم المتدرب ومحاور الحصة والمنطقة المستهدفة.", "قبل الحصة: اسأل عن آخر تمرين، وكيف كان الجسم، وعن العادات الغذائية، ثم ابدأ الإحماء."],
              ["Session header: coach, date, client, session focus and target area.", "Before the session: ask about the last workout, how the body felt and eating habits, then start the warm-up."],
            ),
          },
          {
            title: q("البناء خطوة بخطوة: الإحماء والقوة والتكييف", "Step by step: warm-up, strength and conditioning"),
            start: 2405,
            end: 2673,
            notes: notes(
              ["الإحماء من 3 إلى 4 حركات للمرونة والثبات والتصحيح، بمبدأ RAMP: رفع نبض القلب وحرارة الجسم، والتنشيط، وزيادة المدى الحركي، والتهيئة (Potentiation) بحركات تشبه أداء الحصة.", "مثال للقوة: سكوات 4 مجموعات من 6 إلى 8 عدات بإيقاع 3-1-1 وراحة 90 ثانية، ثم دفع وسحب 3 مجموعات بإيقاع 2-1-1 وراحة 60 ثانية.", "القوة والباور في بداية الحصة والجهاز العصبي في أفضل حالاته، والتمارين متعددة المفاصل قبل غيرها.", "التكييف في النهاية: دوائر، أو HIIT، أو كارديو، أو إطالات."],
              ["A warm-up of 3 to 4 moves for mobility, stability and corrective work, following RAMP: raise heart rate and temperature, activate, mobilize, and potentiate with moves that resemble the session.", "Strength example: squat 4 sets of 6 to 8 reps at a 3-1-1 tempo with 90 seconds rest, then push and pull 3 sets at 2-1-1 with 60 seconds rest.", "Strength and power go first while the nervous system is fresh, and multi-joint exercises before others.", "Conditioning at the end: circuits, HIIT, cardio or stretching."],
            ),
          },
          {
            title: q("لماذا تفشل أغلب البرامج؟ والخلاصة", "Why most programs fail, and the wrap-up"),
            start: 2673,
            end: 2931,
            notes: notes(
              ["لا تتخطَّ مرحلة قبل أن تبنيها.", "لا تستعجل زيادة الأوزان؛ اللعبة لعبة وقت لا لعبة أوزان.", "استمر في التدرج وراعِ حالة المتدرب، ولا تثبت على برنامج مكتوب لستة أسابيع مهما حدث.", "مبدأ الفروق الفردية: لا تنقل برنامج غيرك كما هو."],
              ["Do not skip a phase before you have built it.", "Do not rush to add load; it is a game of time, not of weights.", "Keep progressing and adjust to the client's state; do not stay on a six-week plan whatever happens.", "Individualization: do not copy someone else's program as it is."],
            ),
          },
        ],
      },
    ],
    exam: {
      title: q("الاختبار النهائي: تصميم البرامج المتقدم", "Final exam: Advanced Program Design"),
      intro: q("12 سؤالًا عن محتوى الورشة. تحتاج 70% للنجاح، ولديك 3 محاولات.", "12 questions on the workshop. You need 70% to pass, and you have 3 attempts."),
    },
  },
  {
    slug: "science-behind-strength",
    videoId: "kWaGuqpi9UA",
    summary: q(
      "تسجيل ورشة أونلاين مجانية مع كابتن يوسف حسن عن أساسيات تدريب القوة: العوامل العصبية، وأنواع الألياف العضلية، والمقطع العرضي للعضلة، وأنواع الانقباض، ثم أنواع القوة وكيف تُبرمج كل نوع. بالتعاون مع جمعية علوم الرياضة.",
      "Recording of a free online workshop with Coach Yousef Hassan on strength training fundamentals: neural factors, muscle fibre types, cross-sectional area, types of contraction, then the types of strength and how to program each one. With the Sports Science Association.",
    ),
    audience: q("المدربون والمدربون الشخصيون", "Coaches and personal trainers"),
    outline: [
      {
        title: q("ما ستتعلمه", "What you will learn"),
        items: {
          ar: [
            "كيف يتحكم الجهاز العصبي في القوة",
            "أنواع الألياف العضلية، والمقطع العرضي للعضلة، وترتيب الألياف",
            "أنواع الانقباض العضلي والفرق بين المركزي واللامركزي",
            "القوة القصوى والانفجارية والارتدادية وتحمل القوة، ومنحنى القوة والسرعة",
            "دليل برامج القوة والتخطيط على مدار موسم الرياضي",
          ],
          en: [
            "How the nervous system controls strength",
            "Muscle fibre types, cross-sectional area and fibre arrangement",
            "Types of muscle contraction and concentric versus eccentric",
            "Maximal, explosive and reactive strength, strength endurance, and the force-velocity curve",
            "The strength programming guide and planning across an athlete's season",
          ],
        },
      },
    ],
    modules: [
      {
        title: q("كيف تُنتَج القوة", "Where strength comes from"),
        description: q("الجهاز العصبي، وأنواع الألياف العضلية، وحجم العضلة، وترتيب أليافها.", "The nervous system, muscle fibre types, muscle size and fibre arrangement."),
        lessons: [
          {
            title: q("العوامل العصبية في القوة", "Neural factors in strength"),
            start: 0,
            end: 243,
            notes: notes(
              ["المخ يعطي الأمر للوحدات الحركية (Motor units) التي ترسل إشارات كهربائية لتنقبض العضلة.", "ثلاثة عوامل: تجنيد عدد أكبر من الوحدات الحركية مع زيادة الوزن (Recruitment)، وزيادة معدل الإشارات (Rate coding)، والتوافق بحيث تنقبض الألياف معًا (Synchronization)."],
              ["The brain sends the order to the motor units, which send electrical signals so the muscle contracts.", "Three factors: recruiting more motor units as the load rises, sending signals more often (rate coding), and the fibres pulling together (synchronization)."],
            ),
          },
          {
            title: q("أنواع الألياف العضلية", "Muscle fibre types"),
            start: 243,
            end: 453,
            notes: notes(
              ["النوع الأول بطيء الانقباض (Type I): للتحمل، به ميتوكوندريا أكثر، يقاوم التعب، حجمه أصغر ولونه أحمر.", "النوع الثاني سريع الانقباض (Type II): قوة كبيرة وسريعة لكنه يتعب بسرعة، حجمه أكبر ولونه أفتح.", "لذلك تجد عدّاء المسافات الطويلة غالبًا نحيفًا."],
              ["Type I slow-twitch: for endurance, more mitochondria, fatigue resistant, smaller and red.", "Type II fast-twitch: large, fast force but tires quickly, larger and paler.", "That is why long-distance runners are often lean."],
            ),
          },
          {
            title: q("المقطع العرضي للعضلة", "Cross-sectional area"),
            start: 453,
            end: 628,
            notes: notes(
              ["كل عضلة فيها النوعين بنسب مختلفة؛ السمانة مثلًا غالبًا أغلبها من النوع الأول.", "المقطع العرضي التشريحي: عرض العضلة الذي تراه بعينك (الأمامية أكبر من الخلفية).", "المقطع العرضي الفسيولوجي: اتجاه ترتيب الألياف داخل العضلة."],
              ["Every muscle has both types in different proportions; the calf is usually mostly type I.", "Anatomical cross-sectional area: the width you can see (the quadriceps are bigger than the hamstrings).", "Physiological cross-sectional area: how the fibres are arranged inside the muscle."],
            ),
          },
          {
            title: q("ترتيب الألياف: متوازية ومريشة", "Fibre arrangement: parallel and pennate"),
            start: 628,
            end: 896,
            notes: notes(
              ["الألياف المتوازية (مثل البايسبس والخلفية) تسير مع اتجاه الانقباض: حركة أسرع بقوة أقل.", "الألياف المريشة المائلة (مثل الأمامية) تضع أليافًا أكثر في نفس المساحة: قوة أكبر.", "لذلك لا تُدرَّب كل العضلات بنفس الأحمال، والعضلات المتقابلة (Agonist وAntagonist) توازن الحركة."],
              ["Parallel fibres (such as the biceps and hamstrings) run with the line of pull: faster movement, less force.", "Pennate, angled fibres (such as the quadriceps) fit more fibres in the same space: more force.", "So not every muscle is trained with the same loads, and opposing muscles (agonist and antagonist) balance the movement."],
            ),
          },
        ],
      },
      {
        title: q("الانقباض العضلي", "Muscle contraction"),
        description: q("الأنواع الثلاثة للانقباض، ومتى نستخدم المركزي أو اللامركزي.", "The three types of contraction, and when to use concentric or eccentric work."),
        lessons: [
          {
            title: q("أنواع الانقباض", "Types of contraction"),
            start: 896,
            end: 1020,
            notes: notes(
              ["اللامركزي (Eccentric): العضلة تطول وهي منقبضة، مثل إنزال البار بتحكم.", "المركزي (Concentric): العضلة تقصر، مثل رفع البار.", "الثابت (Isometric): انقباض بدون حركة.", "كل نوع يطوّر القوة بشكل مختلف، لذلك تحكّم في البار صعودًا ونزولًا."],
              ["Eccentric: the muscle lengthens while contracting, such as lowering the bar under control.", "Concentric: the muscle shortens, such as lifting the bar.", "Isometric: contraction without movement.", "Each type develops strength differently, so control the bar on the way up and down."],
            ),
          },
          {
            title: q("المركزي مقابل اللامركزي", "Concentric versus eccentric"),
            start: 1020,
            end: 1278,
            notes: notes(
              ["اللامركزي يُنتج قوة أكبر ويستهلك طاقة (ATP) أقل ويحتاج تجنيدًا عصبيًا أقل، لكنه يسبب تلفًا عضليًا وألمًا بعد التمرين أكثر.", "لتعليم مبتدئ العقلة ابدأ بالنزول البطيء (اللامركزي).", "قبل مباراة أو مع عميل لا يتحمل ألم العضلات، قلّل النزول البطيء."],
              ["Eccentric work produces more force, uses less energy (ATP) and less neural recruitment, but causes more muscle damage and soreness.", "To teach a beginner the pull-up, start with slow lowering (eccentric).", "Before a match, or with a client who handles soreness badly, cut back on slow lowering."],
            ),
          },
        ],
      },
      {
        title: q("أنواع القوة", "Types of strength"),
        description: q("القوة القصوى، والانفجارية، ومنحنى القوة والسرعة، والقوة الارتدادية، وتحمل القوة.", "Maximal strength, explosive strength, the force-velocity curve, reactive strength and strength endurance."),
        lessons: [
          {
            title: q("القوة القصوى", "Maximal strength"),
            start: 1278,
            end: 1609,
            notes: notes(
              ["أنواع القوة الأربعة: القصوى، والانفجارية (الباور)، والارتدادية، وتحمل القوة.", "القوة القصوى تُقاس بالـ 1RM، أي أقصى وزن لعدة واحدة كاملة، في تمارين مركبة مثل السكوات والبنش برس والديدليفت؛ اختبارها مباشرة فيه خطورة وتوجد اختبارات أكثر أمانًا.", "تدريبها: 85 إلى 100% من الـ 1RM، من عدة إلى 3 عدات، وراحة طويلة. إذا استطاع أداء عدات أكثر فزِد الوزن."],
              ["The four types of strength: maximal, explosive (power), reactive and strength endurance.", "Maximal strength is measured as the 1RM, the most weight for one full rep, on compound lifts such as the squat, bench press and deadlift; testing it directly is risky and safer tests exist.", "Training it: 85 to 100% of 1RM, 1 to 3 reps, long rest. If he can do more reps, add weight."],
            ),
          },
          {
            title: q("القوة الانفجارية (الباور)", "Explosive strength (power)"),
            start: 1609,
            end: 1700,
            notes: notes(
              ["الباور = القوة + السرعة: أقصى قوة في أقل وقت.", "أمثلة: الرمي، والوثب، ورفعات الأولمبي مثل السناتش."],
              ["Power = force + speed: the most force in the least time.", "Examples: throws, jumps and Olympic lifts such as the snatch."],
            ),
          },
          {
            title: q("منحنى القوة والسرعة", "The force-velocity curve"),
            start: 1700,
            end: 1848,
            notes: notes(
              ["كلما زاد الوزن قلّت سرعة الحركة.", "المناطق من القوة إلى السرعة: القوة القصوى، ثم القوة-السرعة، ثم الباور (مثلًا 50 إلى 60 كيلو لشخص أقصاه 100 بأسرع حركة)، ثم السرعة-القوة، ثم السرعة بدون وزن.", "مبدأ الخصوصية: لا تطوّر سرعة شخص بأوزان ثقيلة طوال الوقت."],
              ["The heavier the load, the slower the movement.", "The zones from force to speed: maximal strength, strength-speed, power (for example 50 to 60 kg for someone whose max is 100, moved as fast as possible), speed-strength, then unloaded speed.", "Specificity: you do not develop someone's speed with heavy loads all the time."],
            ),
          },
          {
            title: q("القوة الارتدادية ودورة الإطالة والتقصير", "Reactive strength and the stretch-shortening cycle"),
            start: 1848,
            end: 2085,
            notes: notes(
              ["مثل الأستك: شدّه بسرعة واتركه فيذهب أبعد.", "ثلاث مراحل: لامركزي، ثم مرحلة انتقال (Amortization)، ثم مركزي. كلما قصرت مرحلة الانتقال كان الارتداد أسرع.", "تُدرَّب بتمارين البلايومترك مثل النزول من على البوكس والوثب فوق الحواجز."],
              ["Like a rubber band: stretch it fast and let go and it flies farther.", "Three phases: eccentric, then the amortization phase, then concentric. The shorter the amortization, the faster the rebound.", "It is trained with plyometrics such as drops from a box and hurdle jumps."],
            ),
          },
          {
            title: q("تحمل القوة", "Strength endurance"),
            start: 2085,
            end: 2124,
            notes: notes(["قدرة العضلات على الاستمرار في أداء حركة بكفاءة لفترة طويلة، وتُختار التمارين حسب المنطقة المطلوب تطويرها."], ["The muscles' ability to keep doing a movement well for a long time; exercises are chosen by the area to develop."]),
          },
        ],
      },
      {
        title: q("من العلم إلى البرنامج", "From science to the program"),
        description: q("ترتيب عناصر القوة، ودليل البرامج، وتدريب الرياضي على مدار الموسم.", "The order of strength qualities, the programming guide and training an athlete across the season."),
        lessons: [
          {
            title: q("ترتيب عناصر القوة", "The order of strength qualities"),
            start: 2124,
            end: 2218,
            notes: notes(["ترتيب العناصر في غاية الأهمية: البدء بعنصر غير مناسب مع مبتدئ غير جاهز قد يصيبه أو يضعفه."], ["The order matters: starting a beginner who is not ready on the wrong quality can injure or weaken him."]),
          },
          {
            title: q("دليل برامج تدريب القوة", "The strength programming guide"),
            start: 2218,
            end: 2590,
            notes: notes(
              ["الهرم من القاعدة: الثبات، ثم تحمل القوة، ثم التضخيم، ثم القوة القصوى، ثم الباور في القمة.", "تحمل القوة: 50 إلى 70%، 12 إلى 25 عدة، راحة قصيرة. التضخيم: 67 إلى 85%، 6 إلى 12 عدة.", "القوة الأساسية: 75 إلى 85%، 6 إلى 8 عدات. القوة القصوى: 85 إلى 100%، 1 إلى 5 عدات.", "الباور: 30 إلى 70% (غالبًا حوالي 60%)، 1 إلى 5 عدات، وراحة طويلة. القوة الارتدادية: غالبًا بوزن الجسم، 3 إلى 10 عدات بأقصى سرعة."],
              ["The pyramid from the base: stabilization, strength endurance, hypertrophy, maximal strength, then power at the top.", "Strength endurance: 50 to 70%, 12 to 25 reps, short rest. Hypertrophy: 67 to 85%, 6 to 12 reps.", "Basic strength: 75 to 85%, 6 to 8 reps. Maximal strength: 85 to 100%, 1 to 5 reps.", "Power: 30 to 70% (often about 60%), 1 to 5 reps, long rest. Reactive strength: mostly bodyweight, 3 to 10 reps as fast as possible."],
            ),
          },
          {
            title: q("برنامج القوة للرياضيين حسب الموسم", "Strength across an athlete's season"),
            start: 2590,
            end: 2807,
            notes: notes(
              ["خارج الموسم: 3 إلى 4 أيام للتضخيم والقوة القصوى، بعيدًا عن المباريات حتى لا تتأثر السرعة.", "قبل الموسم: الانتقال نحو الحركات السريعة على منحنى القوة والسرعة.", "أثناء الموسم: الحفاظ فقط على ما بُني، يوم إلى يومين في الأسبوع.", "بعد الموسم: راحة أو تمرين خفيف يومين بشدة منخفضة حتى يتعافى الجسم."],
              ["Off-season: 3 to 4 days of hypertrophy and maximal strength, away from matches so speed is not affected.", "Pre-season: move toward fast movements on the force-velocity curve.", "In-season: only maintain what was built, 1 to 2 days a week.", "After the season: rest or two light, low-intensity days so the body recovers."],
            ),
          },
          {
            title: q("الخلاصة والأسئلة", "Summary and questions"),
            start: 2807,
            end: 3045,
            required: false,
            notes: notes(
              ["رياضي عائد من إصابة: ابدأ بالانقباض الثابت، ثم اللامركزي، ثم المركزي، بالتنسيق مع الطبيب أو أخصائي العلاج الطبيعي.", "بعد التعافي الكامل: تحمل القوة ثم باقي المراحل حتى السرعة والقوة والرشاقة."],
              ["An athlete returning from injury: start with isometric work, then eccentric, then concentric, in coordination with the doctor or physiotherapist.", "After full recovery: strength endurance, then the remaining phases up to speed, strength and agility."],
            ),
          },
        ],
      },
    ],
    exam: {
      title: q("الاختبار النهائي: العلم وراء تدريب القوة", "Final exam: The Science Behind Strength Training"),
      intro: q("12 سؤالًا عن محتوى الورشة. تحتاج 70% للنجاح، ولديك 3 محاولات.", "12 questions on the workshop. You need 70% to pass, and you have 3 attempts."),
    },
  },
];
