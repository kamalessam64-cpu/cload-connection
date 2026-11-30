import type { Exam } from "@/lib/exam";
import { peakArticles } from "./articles-peak";

type Bi = { ar: string; en: string };

/**
 * Knowledge hub starting content. Articles are Peak's own teaching material, written for easy reading:
 * short paragraphs, clear headings, tables and a "key idea" box. Every article ends with an auto-graded exam;
 * passing it issues a certificate. Web photos are free-licensed (Pexels or Wikimedia Commons) with their credit.
 */
export type ArticleSeed = {
  id: string;
  kind: "article" | "video" | "download";
  topic: "training" | "science" | "nutrition" | "recovery" | "coaching" | "business";
  title: Bi;
  summary: Bi;
  body: Bi;
  image: string;
  imageAlt: Bi;
  imageCredit: string;
  imageCreditUrl: string;
  link: string;
  author: string;
  date: string;
  exam: string;
};

const exam = (e: Exam) => JSON.stringify({ ...e, maxAttempts: e.maxAttempts ?? 0 });
const tf = (v: boolean) => [v ? "true" : "false"];

// ---------- 1. Overhead Squat Assessment (from Peak's Coach's Field Guide, vol. 01) ----------

const ohsaBodyEn = `> **The idea in one line:** check how an athlete moves before you load a single rep.

### Why this comes first

The Overhead Squat Assessment (OHSA) is a whole-body movement screen. One squat shows you mobility limits and control problems at the **ankle, hip, upper back and shoulder**.

Read it well, and you stop building strength on top of a problem.

### What you need

- Open space, at least 2 × 2 metres
- A phone camera to film from the front, side and back
- Fitted clothes. Shoes are optional
- A wooden stick or light bar (optional, but useful)

### When to run it

- In the first session with any new athlete
- Every 4 to 6 weeks during a training block
- After an injury, a long break or a big change in training load
- Before you start a new movement pattern

### How to set it up

| Point | What the athlete does |
| --- | --- |
| Feet | Shoulder-width apart, toes pointing straight ahead |
| Arms | Straight overhead, upper arms beside the ears |
| Eyes | Looking forward, spine neutral |
| Tempo | 3 seconds down, 1 second pause, 2 seconds up |
| Depth | About chair height. Never force depth |
| Reps | 5 reps for each view: front, side and back |
| Load | **Body weight only.** No bar, no dumbbells, no kettlebell |

> **Coach's cue:** watch the movement, not the position. Problems usually show between reps 2 and 4, when the athlete stops controlling them on purpose.

> **Body weight only:** the assessment is always done without weights, as in the NASM overhead squat assessment. A load hides the compensations you are looking for.

### Front view: 2 things to check

Stand in front of the athlete and scan from the floor up: feet, knees, hips, shoulders. You are looking for symmetry.

**1. Feet turn out**

- Likely too tight or overactive: soleus, outer calf, short head of the biceps femoris, TFL
- Likely weak or underactive: inner calf, inner hamstrings, gracilis, sartorius, popliteus
- What helps: foam rolling and stretching the calves, ankle mobility, single-leg balance with toes forward

**2. Knees cave in (valgus)**

- Likely overactive: adductors, short head of the biceps femoris, TFL, vastus lateralis
- Likely underactive: gluteus medius, gluteus maximus, VMO, deep hip rotators
- What helps: clamshells, single-leg glute bridge, monster walks, banded squat to a box, adductor foam rolling

> **Real example:** an athlete whose knees cave in is given heavy Bulgarian split squats. That is loading a problem. Fix the pattern first with light activation work, then move on to loaded single-leg work.

### Side view: 3 things to check

From the side you read torso angle, the curve of the lower back and how far the arms stay up. These three predict most low-back and shoulder problems under load.

**3. Too much forward lean**

- Likely overactive: calves, hip flexors, abdominals
- Likely underactive: front of the shin (anterior tibialis), gluteus maximus, back extensors
- What helps: ankle mobility at a wall, hip flexor stretch, glute bridge, bird-dog, goblet squat to a box

**4. Lower back arches**

- Likely overactive: hip flexors, back extensors, lats
- Likely underactive: gluteus maximus, hamstrings, deep core muscles
- What helps: dead bug, pelvic tilt drill, 90/90 hip flexor stretch, hip thrust, plank progressions

**5. Arms fall forward**

- Likely overactive: lats, teres major, chest muscles
- Likely underactive: middle and lower trapezius, rhomboids, rotator cuff, rear deltoid
- What helps: lat and chest foam rolling, doorway chest stretch, Y-T-W raises, band pull-apart, upper-back extension on a foam roller

### Back view: 2 things to check

From behind you read the feet and the pelvis.

**6. Heels lift off the floor**

- Likely overactive: calves (soleus and gastrocnemius)
- Likely underactive: anterior tibialis
- What helps: calf foam rolling and stretching, ankle mobility, banded ankle work, heels-raised squat as a bridge

**7. Weight shifts to one side**

- Look at the adductors and TFL on the side the athlete shifts to, and the glute medius on that same side
- What helps: single-side glute medius work, single-leg Romanian deadlift, split-stance exercises
- If you suspect one leg is longer than the other, refer the athlete to a specialist

### Quick reference

| Problem | View | Likely overactive | Likely underactive |
| --- | --- | --- | --- |
| Feet turn out | Front | Soleus, outer calf, TFL | Inner calf, inner hamstrings |
| Knees cave in | Front | Adductors, TFL | Glute medius and maximus, VMO |
| Forward lean | Side | Calves, hip flexors | Anterior tibialis, glute maximus |
| Lower back arches | Side | Hip flexors, back extensors, lats | Glute maximus, hamstrings, deep core |
| Arms fall forward | Side | Lats, chest | Mid and lower traps, rotator cuff |
| Heels lift | Back | Calves | Anterior tibialis |
| Weight shifts | Back | Adductors and TFL on the shift side | Glute medius on the shift side |

### Score each problem from 1 to 3

- **1, mild:** shows only on reps 4 and 5, when the athlete is tired
- **2, moderate:** shows mid-set, and the athlete can fix it when you cue them
- **3, severe:** shows on every rep and does not change with a cue. **Do not load this pattern yet.**

Mark what you see, not what is missing. Then write the athlete's top 3 priorities.

### A 4-week corrective block

This example is for the most common pair in field-sport athletes: **knees cave in plus forward lean**. Run it 3 times a week at the start of the session, before any loaded work.

Each session follows the same order:

1. **Release:** foam roll, 30 seconds per area
2. **Lengthen:** stretch, 30 seconds, twice
3. **Activate:** 8 to 10 reps, 2 sets
4. **Integrate:** practise the whole movement

| Week | Release | Lengthen | Activate | Integrate |
| --- | --- | --- | --- | --- |
| 1 | Calves, adductors, TFL | Standing calf, 90/90 hip flexor | Clamshells, glute bridge | Bodyweight box squat |
| 2 | Calves, adductors, TFL, lats | Calf, hip flexor, doorway chest | Clamshells, single-leg glute bridge, wall slide | Light goblet box squat |
| 3 | Calves, adductors, lats | Hip flexor, lat stretch | Banded monster walks, single-leg RDL, Y-T-W | Goblet squat to full depth |
| 4 | TFL and calves as needed | Only where still needed | Banded squat to box, reverse lunge, band pull-apart | Light front squat to box, then re-test |

### After 4 weeks: what next?

- **Solved:** no problem at the re-test. Move to a normal loaded program and re-test every 6 weeks in season.
- **Better:** the score dropped to 1. Start loaded work with low volume and keep the correctives in the warm-up.
- **No change:** still 2 or 3. Refer the athlete to a physiotherapist or sports-medicine specialist. It may be a structural issue.

> **The principle:** the coach who assesses before training builds on a foundation, not on a problem.`;

const ohsaBodyAr = `> **الفكرة في سطر واحد:** شوف اللاعب بيتحرك إزاي قبل ما تحمّله أي وزن.

### ليه ده أول خطوة

الـ Overhead Squat Assessment (OHSA) فحص حركة للجسم كله. سكوات واحد بيوريك مشاكل المرونة والتحكم في **الكاحل والحوض وأعلى الضهر والكتف**.

لو قريته صح، هتبطل تبني قوة فوق مشكلة.

### محتاج إيه

- مساحة فاضية، 2 × 2 متر على الأقل
- كاميرا موبايل تصوّر من قدام ومن الجنب ومن ورا
- لبس مظبوط على الجسم، والجزمة اختيارية
- عصاية خشب أو بار خفيف (اختياري بس مفيد)

### تعمله إمتى

- في أول جلسة مع أي لاعب جديد
- كل 4 لـ 6 أسابيع في أي مرحلة تدريب
- بعد إصابة، أو انقطاع طويل، أو تغيير كبير في الحمل
- قبل ما تبدأ نمط حركة جديد

### إزاي تجهّزه

| النقطة | اللاعب بيعمل إيه |
| --- | --- |
| الرجلين | بعرض الكتف، وصوابع الرجل لقدام على طول |
| الدراعات | مفرودة فوق الراس، والدراع جنب الودن |
| العين | بصّة لقدام، والعمود الفقري محايد |
| السرعة | 3 ثواني نزول، ثانية ثبات، 2 ثانية طلوع |
| العمق | لحد ارتفاع الكرسي تقريبًا، وماتجبرش العمق أبدًا |
| العدات | 5 عدات لكل زاوية: قدام وجنب وورا |
| الوزن | **وزن الجسم بس.** من غير بار ولا دمبل ولا كيتل بل |

> **نصيحة المدرب:** راقب الحركة مش الوضع. المشاكل غالبًا بتظهر بين العدة 2 و4، لما اللاعب يبطل يتحكم فيها بوعي.

> **وزن الجسم بس:** التقييم بيتعمل دايمًا من غير أوزان، زي تقييم الـ overhead squat بتاع NASM. الوزن بيخبّي المشاكل اللي إنت بتدوّر عليها.

### من قدام: حاجتين تراقبهم

اقف قدام اللاعب وابص من الأرض لفوق: الرجلين، الركب، الحوض، الكتاف. إنت بتدور على التماثل.

**1. الرجلين بتلف لبرا**

- غالبًا مشدودة: السوليس، السمانة من برا، الراس القصيرة للـ biceps femoris، الـ TFL
- غالبًا ضعيفة: السمانة من جوا، الهامسترنج من جوا، الـ gracilis، الـ sartorius، الـ popliteus
- اللي بيساعد: فوم رولر وإطالة للسمانة، مرونة الكاحل، توازن على رجل واحدة وصوابعك لقدام

**2. الركب بتدخل لجوا (valgus)**

- غالبًا مشدودة: الـ adductors، الراس القصيرة للـ biceps femoris، الـ TFL، الـ vastus lateralis
- غالبًا ضعيفة: الـ gluteus medius، الـ gluteus maximus، الـ VMO، عضلات لف الحوض العميقة
- اللي بيساعد: clamshells، glute bridge على رجل واحدة، monster walks، سكوات بالأستيك على بوكس، فوم رولر للـ adductors

> **مثال حقيقي:** لاعب ركبه بتدخل لجوا وبتديله Bulgarian split squat تقيل. كده إنت بتحمّل المشكلة. صلّح النمط الأول بتمارين تنشيط خفيفة، وبعدين ادخل في تمارين الرجل الواحدة بالوزن.

### من الجنب: 3 حاجات تراقبهم

من الجنب بتقرأ ميل الجذع، وشكل أسفل الضهر، والدراعات بتفضل فوق ولا لأ. التلاتة دول بيتوقعوا أغلب مشاكل الضهر والكتف تحت الحمل.

**3. ميل زيادة لقدام**

- غالبًا مشدودة: السمانة، الـ hip flexors، عضلات البطن
- غالبًا ضعيفة: عضلة قدام القصبة (anterior tibialis)، الـ gluteus maximus، عضلات الضهر
- اللي بيساعد: مرونة الكاحل على الحيطة، إطالة الـ hip flexor، glute bridge، bird-dog، goblet squat على بوكس

**4. أسفل الضهر بيتقوّس**

- غالبًا مشدودة: الـ hip flexors، عضلات الضهر، الـ lats
- غالبًا ضعيفة: الـ gluteus maximus، الهامسترنج، عضلات الكور العميقة
- اللي بيساعد: dead bug، تمرين ميل الحوض، إطالة 90/90 للـ hip flexor، hip thrust، تدرج البلانك

**5. الدراعات بتقع لقدام**

- غالبًا مشدودة: الـ lats، الـ teres major، عضلات الصدر
- غالبًا ضعيفة: الترابيس الوسطاني والتحتاني، الـ rhomboids، الـ rotator cuff، الكتف الخلفي
- اللي بيساعد: فوم رولر للـ lats والصدر، إطالة الصدر على الباب، Y-T-W، band pull-apart، فرد أعلى الضهر على الفوم رولر

### من ورا: حاجتين تراقبهم

من ورا بتقرأ القدم والحوض.

**6. الكعب بيترفع من الأرض**

- غالبًا مشدودة: السمانة (soleus وgastrocnemius)
- غالبًا ضعيفة: الـ anterior tibialis
- اللي بيساعد: فوم رولر وإطالة للسمانة، مرونة الكاحل، تمارين الكاحل بالأستيك، سكوات والكعب مرفوع كمرحلة انتقالية

**7. الوزن بيروح لجنب واحد**

- بص على الـ adductors والـ TFL في الجنب اللي بيميل له، والـ gluteus medius في نفس الجنب
- اللي بيساعد: تنشيط الـ glute medius لكل جنب لوحده، Romanian deadlift على رجل واحدة، تمارين الوقفة المتقسمة
- لو شاكك إن رجل أطول من التانية، حوّل اللاعب لمتخصص

### مرجع سريع

| المشكلة | الزاوية | غالبًا مشدودة | غالبًا ضعيفة |
| --- | --- | --- | --- |
| الرجلين بتلف لبرا | قدام | السوليس، السمانة من برا، TFL | السمانة من جوا، الهامسترنج من جوا |
| الركب بتدخل لجوا | قدام | adductors، TFL | glute medius وmaximus، VMO |
| ميل لقدام | جنب | السمانة، hip flexors | anterior tibialis، glute maximus |
| الضهر بيتقوّس | جنب | hip flexors، عضلات الضهر، lats | glute maximus، الهامسترنج، الكور العميق |
| الدراعات بتقع | جنب | lats، الصدر | الترابيس الوسطاني والتحتاني، rotator cuff |
| الكعب بيترفع | ورا | السمانة | anterior tibialis |
| الوزن بيميل | ورا | adductors وTFL في جنب الميل | glute medius في جنب الميل |

### قيّم كل مشكلة من 1 لـ 3

- **1، خفيفة:** بتظهر بس في العدة 4 و5 لما اللاعب يتعب
- **2، متوسطة:** بتظهر في نص المجموعة، واللاعب يقدر يصلحها لما تنبهه
- **3، شديدة:** بتظهر في كل عدة ومش بتتغير مع التنبيه. **ماتحملش النمط ده لسه.**

سجّل اللي إنت شايفه مش اللي مش موجود. وبعدين اكتب أهم 3 أولويات للاعب.

### برنامج تصحيحي 4 أسابيع

المثال ده لأشهر مشكلتين مع لاعبي الرياضات الجماعية: **الركب بتدخل لجوا مع ميل لقدام**. 3 مرات في الأسبوع في أول الجلسة، قبل أي شغل بالوزن.

كل جلسة بنفس الترتيب:

1. **فك:** فوم رولر، 30 ثانية لكل منطقة
2. **إطالة:** 30 ثانية، مرتين
3. **تنشيط:** 8 لـ 10 عدات، مجموعتين
4. **دمج:** تمرّن على الحركة كاملة

| الأسبوع | فك | إطالة | تنشيط | دمج |
| --- | --- | --- | --- | --- |
| 1 | السمانة، adductors، TFL | سمانة واقف، 90/90 hip flexor | clamshells، glute bridge | سكوات على بوكس بوزن الجسم |
| 2 | السمانة، adductors، TFL، lats | سمانة، hip flexor، صدر على الباب | clamshells، glute bridge رجل واحدة، wall slide | goblet squat خفيف على بوكس |
| 3 | السمانة، adductors، lats | hip flexor، إطالة lats | monster walks بالأستيك، RDL رجل واحدة، Y-T-W | goblet squat للعمق الكامل |
| 4 | TFL والسمانة حسب الحاجة | بس اللي لسه محتاج | سكوات بالأستيك على بوكس، reverse lunge، band pull-apart | front squat خفيف على بوكس، وبعدها إعادة الاختبار |

### بعد 4 أسابيع: نعمل إيه؟

- **اتحلت:** مفيش مشكلة في إعادة الاختبار. ادخل في برنامج عادي بالوزن، واختبر تاني كل 6 أسابيع في الموسم.
- **اتحسنت:** التقييم نزل لـ 1. ابدأ الشغل بالوزن بحجم قليل، وخلي التمارين التصحيحية في الإحماء.
- **مفيش تغيير:** لسه 2 أو 3. حوّل اللاعب لأخصائي علاج طبيعي أو طب رياضي، ممكن تكون مشكلة في التركيب نفسه.

> **المبدأ:** المدرب اللي بيقيّم قبل ما يدرّب بيبني على أساس، مش على مشكلة.`;

const ohsaExam = exam({
  passMark: 70,
  maxAttempts: 0,
  questions: [
    {
      id: "reps",
      type: "single",
      text: { en: "How many reps does the athlete do for each view (front, side, back)?", ar: "اللاعب بيعمل كام عدة لكل زاوية (قدام، جنب، ورا)؟" },
      points: 1,
      seconds: 30,
      options: [
        { id: "a", text: { en: "3 reps", ar: "3 عدات" } },
        { id: "b", text: { en: "5 reps", ar: "5 عدات" } },
        { id: "c", text: { en: "10 reps", ar: "10 عدات" } },
      ],
      correct: ["b"],
    },
    {
      id: "load",
      type: "truefalse",
      text: { en: "The overhead squat assessment should be done holding a light barbell.", ar: "تقييم الـ overhead squat المفروض يتعمل وإنت ماسك بار خفيف." },
      points: 1,
      seconds: 20,
      correct: tf(false),
    },
    {
      id: "depth",
      type: "truefalse",
      text: { en: "You should push the athlete to squat as deep as possible during the test.", ar: "المفروض تخلي اللاعب ينزل أعمق ما يقدر أثناء الاختبار." },
      points: 1,
      seconds: 20,
      correct: tf(false),
    },
    {
      id: "views",
      type: "matching",
      text: { en: "Match each problem with the view where you see it best.", ar: "وصّل كل مشكلة بالزاوية اللي بتشوفها منها أحسن." },
      points: 3,
      seconds: 90,
      pairs: [
        { id: "p1", left: { en: "Knees cave in", ar: "الركب بتدخل لجوا" }, right: { en: "Front view", ar: "من قدام" } },
        { id: "p2", left: { en: "Arms fall forward", ar: "الدراعات بتقع لقدام" }, right: { en: "Side view", ar: "من الجنب" } },
        { id: "p3", left: { en: "Heels lift off the floor", ar: "الكعب بيترفع من الأرض" }, right: { en: "Back view", ar: "من ورا" } },
      ],
    },
    {
      id: "valgus",
      type: "multiple",
      text: { en: "When the knees cave in, which muscles are likely underactive? Choose all that apply.", ar: "لما الركب تدخل لجوا، أنهي عضلات غالبًا ضعيفة؟ اختار كل الصح." },
      points: 2,
      seconds: 45,
      options: [
        { id: "a", text: { en: "Gluteus medius", ar: "Gluteus medius" } },
        { id: "b", text: { en: "Adductors", ar: "Adductors" } },
        { id: "c", text: { en: "Gluteus maximus", ar: "Gluteus maximus" } },
        { id: "d", text: { en: "TFL", ar: "TFL" } },
        { id: "e", text: { en: "VMO", ar: "VMO" } },
      ],
      correct: ["a", "c", "e"],
    },
    {
      id: "order",
      type: "ordering",
      text: { en: "Put the steps of a corrective session in the right order.", ar: "رتّب خطوات الجلسة التصحيحية بالترتيب الصح." },
      points: 2,
      seconds: 60,
      options: [
        { id: "release", text: { en: "Release (foam roll)", ar: "فك (فوم رولر)" } },
        { id: "lengthen", text: { en: "Lengthen (stretch)", ar: "إطالة" } },
        { id: "activate", text: { en: "Activate", ar: "تنشيط" } },
        { id: "integrate", text: { en: "Integrate (whole movement)", ar: "دمج (الحركة كاملة)" } },
      ],
    },
    {
      id: "severity",
      type: "single",
      text: { en: "A problem shows on every rep and does not change with a cue. What do you do?", ar: "مشكلة بتظهر في كل عدة ومش بتتغير مع التنبيه. تعمل إيه؟" },
      points: 1,
      seconds: 30,
      options: [
        { id: "a", text: { en: "Load it lightly and see", ar: "حمّله وزن خفيف وشوف" } },
        { id: "b", text: { en: "Do not load this pattern yet", ar: "ماتحملش النمط ده لسه" } },
        { id: "c", text: { en: "Ignore it until the next test", ar: "سيبها لحد الاختبار الجاي" } },
      ],
      correct: ["b"],
    },
    {
      id: "tempo",
      type: "single",
      text: { en: "What is the tempo of each rep?", ar: "سرعة كل عدة قد إيه؟" },
      points: 1,
      seconds: 30,
      options: [
        { id: "a", text: { en: "1 second down, 1 second up", ar: "ثانية نزول وثانية طلوع" } },
        { id: "b", text: { en: "3 seconds down, 1 second pause, 2 seconds up", ar: "3 ثواني نزول، ثانية ثبات، ثانيتين طلوع" } },
        { id: "c", text: { en: "As fast as possible", ar: "أسرع ما يمكن" } },
      ],
      correct: ["b"],
    },
    {
      id: "retest",
      type: "numeric",
      text: { en: "In season, how many weeks between re-tests once the problem is solved?", ar: "في الموسم، كل كام أسبوع تعيد الاختبار بعد ما المشكلة تتحل؟" },
      points: 1,
      seconds: 30,
      answer: 6,
      tolerance: 0,
    },
    {
      id: "refer",
      type: "truefalse",
      text: { en: "If nothing changes after 4 weeks, refer the athlete to a physiotherapist or sports-medicine specialist.", ar: "لو مفيش تغيير بعد 4 أسابيع، حوّل اللاعب لأخصائي علاج طبيعي أو طب رياضي." },
      points: 1,
      seconds: 20,
      correct: tf(true),
    },
  ],
});

// ---------- 2. Growth happens after training ----------

const growthExam = exam({
  passMark: 70,
  maxAttempts: 0,
  questions: [
    {
      id: "phases",
      type: "ordering",
      text: { en: "Put the four phases of the training response in order.", ar: "رتّب المراحل الأربع لاستجابة الجسم للتمرين." },
      points: 2,
      seconds: 60,
      options: [
        { id: "fatigue", text: { en: "Fatigue", ar: "الإجهاد" } },
        { id: "recovery", text: { en: "Recovery", ar: "التعافي" } },
        { id: "super", text: { en: "Supercompensation", ar: "التعويض الزائد" } },
        { id: "detraining", text: { en: "Detraining", ar: "فقدان التكيف" } },
      ],
    },
    {
      id: "during",
      type: "truefalse",
      text: { en: "Progress happens during the training session itself.", ar: "التطور بيحصل أثناء الحصة نفسها." },
      points: 1,
      seconds: 20,
      correct: tf(false),
    },
    {
      id: "late",
      type: "single",
      text: { en: "What happens if the next session comes too late?", ar: "إيه اللي بيحصل لو الحصة الجاية اتأخرت كتير؟" },
      points: 1,
      seconds: 30,
      options: [
        { id: "a", text: { en: "The gain fades back to baseline", ar: "المكسب بيرجع للمستوى الأساسي" } },
        { id: "b", text: { en: "Performance keeps rising", ar: "الأداء بيفضل يزيد" } },
        { id: "c", text: { en: "Fatigue gets worse", ar: "الإجهاد بيزيد" } },
      ],
      correct: ["a"],
    },
    {
      id: "help",
      type: "multiple",
      text: { en: "What helps the body recover? Choose all that apply.", ar: "إيه اللي بيساعد الجسم يتعافى؟ اختار كل الصح." },
      points: 2,
      seconds: 45,
      options: [
        { id: "a", text: { en: "Rest", ar: "الراحة" } },
        { id: "b", text: { en: "Food", ar: "الأكل" } },
        { id: "c", text: { en: "Sleep", ar: "النوم" } },
        { id: "d", text: { en: "Another hard session right away", ar: "حصة صعبة تانية على طول" } },
      ],
      correct: ["a", "b", "c"],
    },
    {
      id: "super",
      type: "single",
      text: { en: "Supercompensation means performance is:", ar: "التعويض الزائد معناه إن الأداء:" },
      points: 1,
      seconds: 30,
      options: [
        { id: "a", text: { en: "Below baseline", ar: "تحت المستوى الأساسي" } },
        { id: "b", text: { en: "Back at baseline", ar: "رجع للمستوى الأساسي" } },
        { id: "c", text: { en: "Above the old baseline for a while", ar: "فوق المستوى القديم لفترة" } },
      ],
      correct: ["c"],
    },
  ],
});

// ---------- 3. Volume, intensity and progressive overload ----------

const volumeExam = exam({
  passMark: 70,
  maxAttempts: 0,
  questions: [
    {
      id: "terms",
      type: "matching",
      text: { en: "Match each idea with what it means.", ar: "وصّل كل فكرة بمعناها." },
      points: 3,
      seconds: 90,
      pairs: [
        { id: "v", left: { en: "Volume", ar: "الحجم" }, right: { en: "How much work you do", ar: "كمية الشغل" } },
        { id: "i", left: { en: "Intensity", ar: "الشدة" }, right: { en: "How hard each piece of work is", ar: "صعوبة كل جزء من الشغل" } },
        { id: "o", left: { en: "Progressive overload", ar: "الحمل التدريجي" }, right: { en: "Raising the demand step by step", ar: "زيادة المطلوب خطوة بخطوة" } },
      ],
    },
    {
      id: "pull",
      type: "truefalse",
      text: { en: "High training volume usually needs lower intensity.", ar: "الحجم العالي غالبًا محتاج شدة أقل." },
      points: 1,
      seconds: 20,
      correct: tf(true),
    },
    {
      id: "step",
      type: "single",
      text: { en: "How should you raise the training demand?", ar: "تزوّد المطلوب في التمرين إزاي؟" },
      points: 1,
      seconds: 30,
      options: [
        { id: "a", text: { en: "Raise everything at once", ar: "زوّد كل حاجة مرة واحدة" } },
        { id: "b", text: { en: "One thing at a time, by a small amount", ar: "حاجة واحدة في المرة، بكمية صغيرة" } },
        { id: "c", text: { en: "Only when the athlete asks", ar: "بس لما اللاعب يطلب" } },
      ],
      correct: ["b"],
    },
    {
      id: "build",
      type: "ordering",
      text: { en: "Put the steps for building a program in order.", ar: "رتّب خطوات بناء البرنامج." },
      points: 2,
      seconds: 60,
      options: [
        { id: "goal", text: { en: "Start from the goal and starting point", ar: "ابدأ من الهدف ومستوى اللاعب" } },
        { id: "moves", text: { en: "Choose the movements", ar: "اختار الحركات" } },
        { id: "set", text: { en: "Set volume and intensity", ar: "حدد الحجم والشدة" } },
        { id: "plan", text: { en: "Plan the progression", ar: "خطط للتدرج" } },
        { id: "review", text: { en: "Test, review and adjust", ar: "اختبر وراجع وعدّل" } },
      ],
    },
  ],
});

export const articles: ArticleSeed[] = [
  ...peakArticles,
  {
    id: "overhead-squat-assessment",
    kind: "article",
    topic: "coaching",
    title: { en: "Overhead Squat Assessment: a 7-point movement screen", ar: "تقييم الـ Overhead Squat: فحص الحركة في 7 نقط" },
    summary: {
      en: "Check how an athlete moves before you load a single rep: setup, the 7 problems to look for, how to score them and a 4-week corrective plan.",
      ar: "شوف اللاعب بيتحرك إزاي قبل ما تحمّله أي وزن: التجهيز، و7 مشاكل تدور عليها، وإزاي تقيّمها، وبرنامج تصحيحي 4 أسابيع.",
    },
    body: { en: ohsaBodyEn, ar: ohsaBodyAr },
    image: "/photos/web/posture-assessment.webp",
    imageAlt: {
      en: "A coach kneels behind a standing client in a bright studio, checking the back of her knees and her leg alignment during a movement assessment.",
      ar: "مدربة راكعة ورا عميلة واقفة في استوديو منور، بتفحص ورا ركبها واستقامة رجليها أثناء تقييم الحركة.",
    },
    imageCredit: "Photo: Yan Krukau, Pexels",
    imageCreditUrl: "https://www.pexels.com/photo/woman-in-white-dress-up-shirt-touching-the-back-of-knees-of-woman-in-white-t-shirt-5793651/",
    link: "",
    author: "Kamal El-Azab",
    date: "2026-05-16",
    exam: ohsaExam,
  },
  {
    id: "growth-happens-after-training",
    kind: "article",
    topic: "science",
    title: { en: "Growth happens after training, not during it", ar: "التطور بيحصل بعد التمرين، مش أثناءه" },
    summary: {
      en: "The four phases of the training response, and what they mean for how you plan rest.",
      ar: "المراحل الأربع لاستجابة الجسم للتمرين، وإزاي تأثر على تخطيط الراحة.",
    },
    body: {
      en: "> **The idea in one line:** you get fitter while you recover, so plan rest as carefully as work.\n\n### The four phases\n\n| Phase | What happens |\n| --- | --- |\n| **Fatigue** | Right after a session, performance drops below your normal level |\n| **Recovery** | With rest, food and sleep the body repairs what the session asked of it |\n| **Supercompensation** | If the next session comes at the right time, performance rises above the old level for a while. This is where progress comes from |\n| **Detraining** | Wait too long and the gain fades back to the old level |\n\n![Two runners after a race sitting on mats on the grass and rolling their legs on foam rollers](/photos/web/foam-rolling-recovery.webp \"Recovery is part of training: two runners use foam rollers after a race. Photo: Roger Mommaerts, CC BY-SA 2.0, Wikimedia Commons\")\n\n### What to do with this\n\n- Plan rest as carefully as you plan work.\n- Give a hard session enough recovery before the next hard session.\n- Watch how each athlete responds and adjust the timing, not just the load.\n\n> **Remember:** training is the signal. Recovery is when the body answers it.",
      ar: "> **الفكرة في سطر واحد:** إنت بتتحسن وإنت بتتعافى، فخطط للراحة بنفس اهتمامك بالشغل.\n\n### المراحل الأربع\n\n| المرحلة | بيحصل إيه |\n| --- | --- |\n| **الإجهاد** | بعد الحصة على طول، الأداء بينزل تحت مستواك العادي |\n| **التعافي** | مع الراحة والأكل والنوم الجسم بيصلّح اللي الحصة طلبته منه |\n| **التعويض الزائد** | لو الحصة الجاية جت في وقتها، الأداء بيطلع فوق المستوى القديم لفترة. ومن هنا بييجي التطور |\n| **فقدان التكيف** | لو استنيت كتير، المكسب بيرجع للمستوى القديم |\n\n![اتنين عدّائين بعد سباق قاعدين على مراتب على النجيلة وبيعملوا فوم رولر لرجليهم](/photos/web/foam-rolling-recovery.webp \"التعافي جزء من التدريب: عدّائين بيستخدموا الفوم رولر بعد السباق. الصورة: Roger Mommaerts، رخصة CC BY-SA 2.0، ويكيميديا كومنز\")\n\n### تعمل إيه بالمعلومة دي\n\n- خطط للراحة بنفس اهتمامك بالشغل.\n- الحصة الصعبة محتاجة تعافي كفاية قبل الحصة الصعبة اللي بعدها.\n- تابع استجابة كل لاعب وعدّل التوقيت، مش الحمل بس.\n\n> **افتكر:** التمرين هو الإشارة، والتعافي هو الوقت اللي الجسم بيرد فيه عليها.",
    },
    image: "/photos/web/foam-rolling-recovery.webp",
    imageAlt: {
      en: "Two runners wearing race bibs sit on blue mats in a park, rolling the backs of their legs on black foam rollers after an event.",
      ar: "اتنين عدّائين لابسين أرقام السباق قاعدين على مراتب زرقا في جنينة، وبيعملوا فوم رولر لورا رجليهم بعد السباق.",
    },
    imageCredit: "Photo: Roger Mommaerts, CC BY-SA 2.0, via Wikimedia Commons",
    imageCreditUrl: "https://commons.wikimedia.org/wiki/File:Foam_rolling.jpg",
    link: "",
    author: "Peak Performers",
    date: "2026-10-01",
    exam: growthExam,
  },
  {
    id: "volume-intensity-progressive-overload",
    kind: "article",
    topic: "training",
    title: { en: "Volume, intensity and progressive overload", ar: "الحجم والشدة والحمل التدريجي" },
    summary: {
      en: "The three ideas from our program design workshop that every training plan is built on.",
      ar: "التلات أفكار من ورشة تصميم البرامج اللي أي خطة تدريب مبنية عليها.",
    },
    body: {
      en: "> **The idea in one line:** decide how much, how hard, and how it grows, one step at a time.\n\n### Three words every plan uses\n\n| Idea | Meaning | Examples |\n| --- | --- | --- |\n| **Volume** | How much work you do | Sets, reps, total load, distance |\n| **Intensity** | How hard each piece of work is | Load compared with your best, speed compared with your fastest |\n| **Progressive overload** | Raising the demand step by step | A little more load, reps or speed over the weeks |\n\nVolume and intensity pull against each other. High volume needs lower intensity, and very high intensity allows only a little volume.\n\n![A man in a grey hoodie stands under a barbell resting on his upper back in a gym rack, ready to squat](/photos/web/barbell-training.webp \"Every set has a volume and an intensity. Photo: Nenad Stojkovic, CC BY 2.0, Wikimedia Commons\")\n\n### How to progress safely\n\n- Raise **one thing at a time**.\n- Raise it by a **small amount**.\n- Check how the athlete responds before the next step.\n\n### A simple order to build a program\n\n1. Start from the goal and the athlete's starting point.\n2. Choose the movements that serve the goal.\n3. Set volume and intensity for the first block.\n4. Plan how and when each will progress.\n5. Test, review and adjust.",
      ar: "> **الفكرة في سطر واحد:** حدد هتعمل قد إيه، وبصعوبة قد إيه، وهيزيد إزاي، خطوة بخطوة.\n\n### تلات كلمات أي خطة بتستخدمها\n\n| الفكرة | معناها | أمثلة |\n| --- | --- | --- |\n| **الحجم** | كمية الشغل | مجموعات، عدات، إجمالي الوزن، المسافة |\n| **الشدة** | صعوبة كل جزء من الشغل | الوزن مقارنة بأقصى وزن، السرعة مقارنة بأقصى سرعة |\n| **الحمل التدريجي** | زيادة المطلوب خطوة بخطوة | وزن أو عدات أو سرعة أكتر شوية مع الأسابيع |\n\nالحجم والشدة عكس بعض. الحجم العالي محتاج شدة أقل، والشدة العالية جدًا بتسمح بحجم قليل بس.\n\n![راجل لابس هودي رمادي واقف تحت بار على أعلى ضهره في راك الجيم وجاهز يعمل سكوات](/photos/web/barbell-training.webp \"كل مجموعة ليها حجم وشدة. الصورة: Nenad Stojkovic، رخصة CC BY 2.0، ويكيميديا كومنز\")\n\n### تزوّد بأمان إزاي\n\n- زوّد **حاجة واحدة بس** في المرة.\n- زوّدها **بكمية صغيرة**.\n- شوف استجابة اللاعب قبل الخطوة اللي بعدها.\n\n### ترتيب بسيط لبناء البرنامج\n\n1. ابدأ من الهدف ومن مستوى اللاعب الحالي.\n2. اختار الحركات اللي تخدم الهدف.\n3. حدد الحجم والشدة لأول مرحلة.\n4. خطط إمتى وإزاي كل واحد هيزيد.\n5. اختبر وراجع وعدّل.",
    },
    image: "/photos/web/barbell-training.webp",
    imageAlt: {
      en: "A man in a grey hoodie, seen from behind, grips a loaded barbell resting on his upper back inside a gym squat rack.",
      ar: "راجل لابس هودي رمادي من ضهره، ماسك بار عليه أوزان على أعلى ضهره جوه راك السكوات في الجيم.",
    },
    imageCredit: "Photo: Nenad Stojkovic, CC BY 2.0, via Wikimedia Commons",
    imageCreditUrl: "https://commons.wikimedia.org/wiki/File:Young_attractive_man_athlete_doing_exercise_with_the_barbell_in_the_gym.jpg",
    link: "",
    author: "Peak Performers",
    date: "2026-10-08",
    exam: volumeExam,
  },
  {
    id: "employee-development-ugd",
    kind: "video",
    topic: "business",
    title: { en: "Employee development workshop at UGD", ar: "ورشة تطوير أداء الموظفين في UGD" },
    summary: {
      en: "A look at our corporate workshop on movement, activity and performance at work.",
      ar: "لقطات من ورشتنا للشركات عن الحركة والنشاط والأداء في الشغل.",
    },
    body: { en: "", ar: "" },
    image: "/photos/ugd.webp",
    imageAlt: { en: "Kamal El-Azab presenting an employee development workshop at UGD.", ar: "كمال العزب بيقدم ورشة تطوير أداء الموظفين في UGD." },
    imageCredit: "Photo: Peak Performers",
    imageCreditUrl: "https://www.instagram.com/reel/Dd6f_5URMNo/",
    link: "https://www.instagram.com/reel/Dd6f_5URMNo/",
    author: "Peak Performers",
    date: "2026-09-15",
    exam: "",
  },
];
