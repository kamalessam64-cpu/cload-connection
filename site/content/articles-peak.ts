import type { Exam } from "@/lib/exam";
import type { ArticleSeed } from "./articles";

/**
 * Peak's own guides from the "Session Structure" Drive folder, rewritten for easy reading in English and Arabic.
 * Photos are free to use from Pexels (credit kept with each photo). Every guide ends with an auto-graded exam.
 */

const exam = (e: Exam) => JSON.stringify({ ...e, maxAttempts: e.maxAttempts ?? 0 });
const tf = (v: boolean) => [v ? "true" : "false"];
const opt = (id: string, en: string, ar: string) => ({ id, text: { en, ar } });
const pexels = (name: string) => `Photo: ${name}, Pexels`;

// ---------- Anterior pelvic tilt ----------

const apt: ArticleSeed = {
  id: "anterior-pelvic-tilt-corrective-protocol",
  kind: "article",
  topic: "coaching",
  title: { en: "Anterior pelvic tilt: a 3-step corrective protocol", ar: "الحوض المايل لقدام: بروتوكول تصحيحي من 3 خطوات" },
  summary: {
    en: "What anterior pelvic tilt is, why it loads the lower back, and how to fix it with inhibit, activate and integrate.",
    ar: "يعني إيه الحوض المايل لقدام، وليه بيضغط على أسفل الضهر، وإزاي تصلّحه بالكبح والتفعيل والدمج.",
  },
  body: {
    en: `> **The idea in one line:** anterior pelvic tilt is not just bad posture. It adds compression to the lower back with every step and every rep.

### What it is: the pelvis as a bowl

Picture the pelvis as a bowl full of water. Tip the bowl forward and water spills from the front. That is **anterior pelvic tilt (APT)**: the front of the pelvis (ASIS) drops and the back (PSIS) rises.

The result is too much arch in the lower back (excessive lumbar extension). That presses the small joints at the back of the spine (facet joints) together and puts extra load on them in every step and every rep.

![A trainer kneels beside a woman lying on a mat with her hips lifted in a glute bridge, guiding the movement](/photos/web/glute-bridge-trainer.webp "The glute bridge: the main activation exercise in this protocol. Photo: Anna Shvets, Pexels")

### Why it happens: lower-crossed syndrome

Behind APT there is usually a muscle imbalance shaped like an X: tight muscles pull the pelvis one way, weak muscles cannot pull it back.

| Too tight (overactive) | Too weak (underactive) |
| --- | --- |
| Iliopsoas: pulls the pelvis forward | Gluteus maximus and medius: do not extend the hip enough |
| Rectus femoris: a hip flexor | Front core: does not hold the pelvis |
| TFL: tight at the side of the hip | Deep abdominals: weak bracing |
| Lower back muscles (lumbar erectors): arch the spine | |

> **Why it matters:** corrective work is not cosmetic. It protects the athlete before heavy loading starts.

### Step 1: Inhibit (release what is tight)

Before you wake up weak muscles, calm the tight ones. Foam rolling lowers the tension in overactive muscles and lets them lengthen, so the right movement becomes possible.

| Exercise | Sets | Time per side | Tempo |
| --- | --- | --- | --- |
| Foam roll: hip flexors | 1 to 2 | 30 to 60 s | Slow |
| Foam roll: TFL | 1 to 2 | 30 to 45 s | Slow |
| Foam roll: upper quads | 1 | 30 s | Slow |

> **Cue:** found a tender spot? Stay on it for 20 to 30 seconds and breathe deeply. The goal is to calm the muscle down, not to cause pain.

### Step 2: Activate (wake up what is weak)

Now teach the glutes to extend the hip and the front core to hold the pelvis, before adding any load.

| Exercise | Sets | Reps | Progression |
| --- | --- | --- | --- |
| Glute bridge, both legs | 2 to 3 | 12 to 15 | 2-second hold at the top |
| Glute bridge, one leg | 2 to 3 | 8 to 10 per side | After mastering both legs |
| Dead bug | 2 to 3 | 8 to 10 per side | Controlled and slow |

> **Cue:** in the bridge, squeeze the glutes, do not arch the back. In the dead bug, the lower back stays pressed into the floor the whole time. That shows the core is holding the pelvis.

### Step 3: Integrate (load the new pattern)

Last step: practise the new pattern under a light load so the body learns it as a whole movement.

| Exercise | Sets | Reps | Load |
| --- | --- | --- | --- |
| Goblet squat | 2 to 3 | 8 to 10 | Light |
| Tall-kneeling hip hinge | 2 | 10 to 12 | Bodyweight |

Checkpoints: neutral back (not arched), core braced the whole time, ribs down over the pelvis, controlled descent.

> **The golden cue:** keep a neutral pelvis. If form breaks, lower the load or go back to activation.

### What happens if you leave it

| Short term | Long term |
| --- | --- |
| Limited hip extension | Chronic lower back pain |
| Weaker force transfer to the posterior chain | Disc problems in harder cases |
| Constant tightness in the lower back | Training performance drops |

### Suggested weekly structure

| Stage | How often | When |
| --- | --- | --- |
| Inhibit (foam roll) | Daily | Before training, in the warm-up |
| Activate (bridge and dead bug) | 4 to 5 times a week | Warm-up or a separate short session |
| Integrate (goblet squat) | 2 to 3 times a week | Start of the session |

Re-assess after 4 to 6 weeks. Corrective work stays in the warm-up; its volume drops once the pattern is stable.

> **The rule:** fix posture first. It is the foundation everything else is built on.`,
    ar: `> **الفكرة في سطر واحد:** الحوض المايل لقدام مش مجرد وقفة وحشة. ده ضغط زيادة على أسفل الضهر في كل خطوة وكل عدة.

### يعني إيه: الحوض زي طبق

تخيّل الحوض طبق فيه ميّة. لو الطبق مال لقدام، الميّة بتدلق من قدام. ده بالظبط الـ **anterior pelvic tilt (APT)**: قدام الحوض (ASIS) بينزل، وورا الحوض (PSIS) بيطلع.

النتيجة تقوّس زيادة في أسفل الضهر (excessive lumbar extension). ده بيضغط المفاصل الصغيرة اللي ورا العمود الفقري (facet joints) ويحط عليها حمل زيادة في كل خطوة وكل عدة.

![مدربة قاعدة جنب ست نايمة على مرتبة ورافعة وسطها في تمرين glute bridge وبتوجّه الحركة](/photos/web/glute-bridge-trainer.webp "الـ glute bridge: أهم تمرين تفعيل في البروتوكول ده. الصورة: Anna Shvets، Pexels")

### ليه بيحصل: الـ Lower-Crossed Syndrome

ورا الـ APT غالبًا اختلال عضلي على شكل علامة X: عضلات مشدودة بتشد الحوض في اتجاه، وعضلات ضعيفة مش قادرة ترجّعه.

| مشدودة (overactive) | ضعيفة (underactive) |
| --- | --- |
| Iliopsoas: بتشد الحوض لقدام | Gluteus max وmed: مش بتفرد الـ hip كفاية |
| Rectus femoris: من الـ hip flexors | الكور الأمامي: مش ماسك الحوض |
| TFL: مشدودة على جنب الحوض | عضلات البطن العميقة: ضعف في الـ bracing |
| عضلات أسفل الضهر (lumbar erectors): بتقوّس العمود | |

> **ليه ده مهم:** التمارين التصحيحية مش هدف تجميلي. دي بتحمي اللاعب قبل ما يبدأ الأوزان التقيلة.

### الخطوة 1: الكبح (Inhibit)

قبل ما تفعّل الضعيف، لازم تهدّي المشدود. الفوم رولر بيقلل الشد في العضلات المشدودة ويخليها تتمد، فالحركة الصح تبقى ممكنة.

| التمرين | المجموعات | الوقت لكل جنب | السرعة |
| --- | --- | --- | --- |
| فوم رولر: hip flexors | 1 لـ 2 | 30 لـ 60 ثانية | بطيء |
| فوم رولر: TFL | 1 لـ 2 | 30 لـ 45 ثانية | بطيء |
| فوم رولر: أعلى الفخذ | 1 | 30 ثانية | بطيء |

> **تنبيه:** لو لقيت نقطة بتوجع، اقف عليها 20 لـ 30 ثانية مع نفس عميق. الهدف إن العضلة تهدى، مش الألم.

### الخطوة 2: التفعيل (Activate)

دلوقتي نعلّم الـ glutes تفرد الـ hip، والكور الأمامي يمسك الحوض، قبل ما نزود أي وزن.

| التمرين | المجموعات | العدات | التدرج |
| --- | --- | --- | --- |
| Glute bridge بالرجلين | 2 لـ 3 | 12 لـ 15 | ثبات ثانيتين فوق |
| Glute bridge برجل واحدة | 2 لـ 3 | 8 لـ 10 لكل جنب | بعد إتقان الرجلين |
| Dead bug | 2 لـ 3 | 8 لـ 10 لكل جنب | متحكم وبطيء |

> **تنبيه:** في الـ bridge اعصر الـ glutes ومتقوّسش ضهرك. وفي الـ dead bug أسفل الضهر يفضل لازق في الأرض طول الحركة، ده دليل إن الكور ماسك الحوض.

### الخطوة 3: الدمج (Integrate)

آخر خطوة: نتمرن على النمط الجديد بوزن خفيف عشان الجسم يتعلمه كحركة كاملة.

| التمرين | المجموعات | العدات | الوزن |
| --- | --- | --- | --- |
| Goblet squat | 2 لـ 3 | 8 لـ 10 | خفيف |
| Hip hinge وإنت راكع | 2 | 10 لـ 12 | وزن الجسم |

نقاط المراجعة: ضهر محايد (مش متقوّس)، الكور مشدود طول الحركة، الضلوع لتحت فوق الحوض، نزول متحكم.

> **التنبيه الذهبي:** حافظ على حوض محايد. لو الطريقة باظت، قلّل الوزن أو ارجع للتفعيل.

### لو سبت الـ APT من غير تصحيح

| على المدى القريب | على المدى البعيد |
| --- | --- |
| تقييد في الـ hip extension | ألم مزمن في أسفل الضهر |
| ضعف في نقل القوة للـ posterior chain | مشاكل في الـ disc في الحالات الصعبة |
| شد مستمر في أسفل الضهر | هبوط في الأداء التدريبي |

### الأسبوع المقترح

| المرحلة | كام مرة | إمتى |
| --- | --- | --- |
| كبح (فوم رولر) | يوميًا | قبل التمرين، في الإحماء |
| تفعيل (bridge وdead bug) | 4 لـ 5 مرات في الأسبوع | الإحماء أو جلسة قصيرة لوحدها |
| دمج (goblet squat) | 2 لـ 3 مرات في الأسبوع | أول الجلسة |

أعد التقييم بعد 4 لـ 6 أسابيع. التمارين التصحيحية بتفضل في الإحماء، وحجمها بيقل لما النمط يثبت.

> **القاعدة:** صلّح الـ posture الأول. هو الأساس اللي كل حاجة بتتبني عليه.`,
  },
  image: "/photos/web/glute-bridge-trainer.webp",
  imageAlt: {
    en: "A trainer kneels on a mat beside a woman who lifts her hips into a glute bridge, one hand guiding her movement.",
    ar: "مدربة قاعدة على المرتبة جنب ست رافعة وسطها في تمرين glute bridge، وإيدها بتوجّه الحركة.",
  },
  imageCredit: pexels("Anna Shvets"),
  imageCreditUrl: "https://www.pexels.com/photo/woman-doing-pelvic-floor-exercise-lying-on-purple-yoga-mat-with-personal-trainer-4587402/",
  link: "",
  author: "Kamal El-Azab",
  date: "2026-06-21",
  exam: exam({
    passMark: 70,
    maxAttempts: 0,
    questions: [
      {
        id: "bowl",
        type: "single",
        text: { en: "In anterior pelvic tilt, what happens to the front of the pelvis (ASIS)?", ar: "في الـ anterior pelvic tilt، إيه اللي بيحصل لقدام الحوض (ASIS)؟" },
        points: 1,
        seconds: 30,
        options: [opt("a", "It drops forward", "بينزل لقدام"), opt("b", "It rises up", "بيطلع لفوق"), opt("c", "It does not move", "مش بيتحرك")],
        correct: ["a"],
      },
      {
        id: "tight",
        type: "multiple",
        text: { en: "Which muscles are usually too tight in APT? Choose all that apply.", ar: "أنهي عضلات غالبًا مشدودة في الـ APT؟ اختار كل الصح." },
        points: 2,
        seconds: 45,
        options: [opt("a", "Iliopsoas", "Iliopsoas"), opt("b", "Gluteus maximus", "Gluteus maximus"), opt("c", "Rectus femoris", "Rectus femoris"), opt("d", "Lumbar erectors", "Lumbar erectors"), opt("e", "Deep abdominals", "عضلات البطن العميقة")],
        correct: ["a", "c", "d"],
      },
      {
        id: "steps",
        type: "ordering",
        text: { en: "Put the three steps of the protocol in order.", ar: "رتّب الخطوات التلاتة للبروتوكول." },
        points: 2,
        seconds: 45,
        options: [opt("inhibit", "Inhibit", "كبح"), opt("activate", "Activate", "تفعيل"), opt("integrate", "Integrate", "دمج")],
      },
      {
        id: "deadbug",
        type: "truefalse",
        text: { en: "In the dead bug, the lower back should stay pressed into the floor the whole time.", ar: "في الـ dead bug، أسفل الضهر لازم يفضل لازق في الأرض طول الحركة." },
        points: 1,
        seconds: 20,
        correct: tf(true),
      },
      {
        id: "form",
        type: "single",
        text: { en: "During the goblet squat, form breaks. What do you do?", ar: "أثناء الـ goblet squat الطريقة باظت. تعمل إيه؟" },
        points: 1,
        seconds: 30,
        options: [opt("a", "Add load to make it harder", "تزود الوزن"), opt("b", "Lower the load or go back to activation", "تقلل الوزن أو ترجع للتفعيل"), opt("c", "Finish the set anyway", "تكمّل المجموعة عادي")],
        correct: ["b"],
      },
      {
        id: "reassess",
        type: "single",
        text: { en: "When should you re-assess?", ar: "تعيد التقييم إمتى؟" },
        points: 1,
        seconds: 30,
        options: [opt("a", "After 1 week", "بعد أسبوع"), opt("b", "After 4 to 6 weeks", "بعد 4 لـ 6 أسابيع"), opt("c", "After 6 months", "بعد 6 شهور")],
        correct: ["b"],
      },
    ],
  }),
};

// ---------- Recovery ----------

const recovery: ArticleSeed = {
  id: "recovery-performance-guide",
  kind: "article",
  topic: "recovery",
  title: { en: "Recovery and performance: the complete guide", ar: "التعافي والأداء: الدليل الكامل" },
  summary: {
    en: "Recovery is where adaptation happens. The four types of recovery, the methods that work, and the mistakes to avoid.",
    ar: "التعافي هو الوقت اللي الجسم بيتكيّف فيه. الأنواع الأربعة للتعافي، والطرق اللي بتنفع، والأخطاء اللي لازم تتجنبها.",
  },
  body: {
    en: `> **The idea in one line:** recovery is not just rest. It is a planned part of training that lets the body adapt and improve.

### Why recovery matters

Training stresses the body. **Recovery is when the body adapts.** Good recovery brings better strength, muscle growth, endurance and performance. Poor recovery brings fatigue, plateaus and a higher injury risk.

![An athlete stretching his hamstrings on a sunny football field, one leg forward, hands reaching toward the foot](/photos/web/field-stretch.webp "Mobility work is part of active recovery. Photo: RDNE Stock project, Pexels")

### The four types of recovery

| Type | What it means | Examples |
| --- | --- | --- |
| **Passive** | Complete rest | Sleep |
| **Active** | Low-intensity movement | Walking, mobility work |
| **Nutritional** | Refuelling the body | Protein, carbohydrates, water |
| **Psychological** | Rest for the mind | Relaxation, managing stress |

### Methods that work

- **Sleep:** 7 to 9 hours a night, for hormone balance and tissue repair
- **Nutrition:** enough protein, carbohydrates and water
- **Mobility work:** better range of motion, less stiffness
- **Soft tissue work:** foam rolling and massage help circulation
- **Deload weeks:** a planned drop in training intensity or volume
- **Cold and heat:** help manage inflammation and relax

### How coaches should use it

- Match recovery to how hard the training is.
- Check fatigue levels regularly.
- Place rest days on purpose, not by chance.
- Adjust volume and intensity based on performance.
- Teach clients about sleep and daily habits.

### Common mistakes

- Skipping rest days
- Training hard for weeks with no deload
- Poor sleep habits
- Not eating enough
- Relying only on passive rest and doing no active recovery

> **Remember:** recovery is a pillar of performance. Treat it as seriously as training.`,
    ar: `> **الفكرة في سطر واحد:** التعافي مش راحة وبس. ده جزء متخطط من التدريب بيخلي الجسم يتكيف ويتحسن.

### ليه التعافي مهم

التمرين بيعمل ضغط على الجسم. **والتعافي هو الوقت اللي الجسم بيتكيف فيه.** التعافي الكويس بيجيب قوة أحسن وعضل أكتر وتحمّل وأداء أعلى. والتعافي الضعيف بيجيب إجهاد، ووقوف في التطور، وفرصة إصابة أعلى.

![لاعب بيعمل إطالة للعضلة الخلفية في ملعب كورة في يوم مشمس، رجل لقدام وإيديه رايحة ناحية القدم](/photos/web/field-stretch.webp "تمارين المرونة جزء من التعافي النشط. الصورة: RDNE Stock project، Pexels")

### أنواع التعافي الأربعة

| النوع | معناه | أمثلة |
| --- | --- | --- |
| **سلبي** | راحة كاملة | النوم |
| **نشط** | حركة خفيفة | المشي، تمارين المرونة |
| **غذائي** | تعويض الجسم | بروتين، كربوهيدرات، مية |
| **نفسي** | راحة للدماغ | استرخاء، التعامل مع الضغط |

### الطرق اللي بتنفع

- **النوم:** 7 لـ 9 ساعات في الليلة، لتوازن الهرمونات وإصلاح الأنسجة
- **الأكل:** بروتين وكربوهيدرات ومية كفاية
- **تمارين المرونة:** مدى حركة أحسن وتيبّس أقل
- **العمل على الأنسجة:** الفوم رولر والمساج بيحسنوا الدورة الدموية
- **أسابيع الـ deload:** تقليل متخطط في شدة أو حجم التمرين
- **البارد والسخن:** بيساعدوا في التحكم في الالتهاب والاسترخاء

### المدرب يستخدمه إزاي

- خلّي التعافي على قد صعوبة التمرين.
- تابع مستوى الإجهاد بانتظام.
- حط أيام الراحة عن قصد، مش بالصدفة.
- عدّل الحجم والشدة حسب الأداء.
- علّم العملاء عن النوم وعاداتهم اليومية.

### أخطاء شائعة

- تجاهل أيام الراحة
- تمرين تقيل أسابيع من غير deload
- عادات نوم وحشة
- أكل مش كفاية
- الاعتماد على الراحة السلبية بس من غير تعافي نشط

> **افتكر:** التعافي عمود من أعمدة الأداء. اتعامل معاه بنفس جدية التمرين.`,
  },
  image: "/photos/web/field-stretch.webp",
  imageAlt: {
    en: "An athlete in a grey T-shirt stretches on a sunny football field: one leg straight in front, hands reaching toward the foot, goalposts and trees behind.",
    ar: "لاعب لابس تيشيرت رمادي بيعمل إطالة في ملعب كورة مشمس: رجل مفرودة قدامه وإيديه رايحة ناحية القدم، ووراه العارضة والشجر.",
  },
  imageCredit: pexels("RDNE Stock project"),
  imageCreditUrl: "https://www.pexels.com/photo/man-doing-leg-stretches-7187811/",
  link: "",
  author: "Kamal El-Azab",
  date: "2026-04-17",
  exam: exam({
    passMark: 70,
    maxAttempts: 0,
    questions: [
      {
        id: "types",
        type: "matching",
        text: { en: "Match each type of recovery with an example.", ar: "وصّل كل نوع تعافي بمثال." },
        points: 4,
        seconds: 90,
        pairs: [
          { id: "p", left: { en: "Passive", ar: "سلبي" }, right: { en: "Sleep", ar: "النوم" } },
          { id: "a", left: { en: "Active", ar: "نشط" }, right: { en: "Walking or mobility work", ar: "مشي أو تمارين مرونة" } },
          { id: "n", left: { en: "Nutritional", ar: "غذائي" }, right: { en: "Protein and water", ar: "بروتين ومية" } },
          { id: "s", left: { en: "Psychological", ar: "نفسي" }, right: { en: "Managing stress", ar: "التعامل مع الضغط" } },
        ],
      },
      {
        id: "sleep",
        type: "single",
        text: { en: "How much sleep does the guide recommend?", ar: "الدليل بينصح بكام ساعة نوم؟" },
        points: 1,
        seconds: 30,
        options: [opt("a", "5 to 6 hours", "5 لـ 6 ساعات"), opt("b", "7 to 9 hours", "7 لـ 9 ساعات"), opt("c", "10 to 12 hours", "10 لـ 12 ساعة")],
        correct: ["b"],
      },
      {
        id: "deload",
        type: "single",
        text: { en: "What is a deload week?", ar: "يعني إيه أسبوع deload؟" },
        points: 1,
        seconds: 30,
        options: [opt("a", "A week with no training at all", "أسبوع من غير تمرين خالص"), opt("b", "A planned drop in training intensity or volume", "تقليل متخطط في شدة أو حجم التمرين"), opt("c", "A week of maximum testing", "أسبوع اختبارات قصوى")],
        correct: ["b"],
      },
      {
        id: "where",
        type: "truefalse",
        text: { en: "Adaptation happens mainly during recovery, not during the training session.", ar: "التكيّف بيحصل أساسًا وقت التعافي، مش أثناء الحصة." },
        points: 1,
        seconds: 20,
        correct: tf(true),
      },
      {
        id: "mistakes",
        type: "multiple",
        text: { en: "Which of these are common recovery mistakes? Choose all that apply.", ar: "أنهي دول أخطاء شائعة في التعافي؟ اختار كل الصح." },
        points: 2,
        seconds: 45,
        options: [opt("a", "Skipping rest days", "تجاهل أيام الراحة"), opt("b", "Planning deload weeks", "التخطيط لأسابيع deload"), opt("c", "Poor sleep habits", "عادات نوم وحشة"), opt("d", "Relying only on passive rest", "الاعتماد على الراحة السلبية بس")],
        correct: ["a", "c", "d"],
      },
    ],
  }),
};

// ---------- Session structure ----------

const session: ArticleSeed = {
  id: "session-structure-guide-for-coaches",
  kind: "article",
  topic: "coaching",
  title: { en: "Session structure: a guide for coaches", ar: "هيكل الجلسة: دليل للمدربين" },
  summary: {
    en: "Collect the right data, set one objective, then build every session in the same order, from warm-up to cool-down.",
    ar: "اجمع البيانات الصح، وحدد هدف واحد، وبعدين ابني كل جلسة بنفس الترتيب، من الإحماء لحد التهدئة.",
  },
  body: {
    en: `> **The idea in one line:** collect the client's data first, define one objective, then build the session in a fixed order.

The order Peak uses, inspired by the NASM session flow:

**Warm-up → Core → Balance → Plyometric → SAQ → Resistance → Cool-down**

![A personal trainer and a client sit side by side on a gym bench, reviewing a training plan on a clipboard](/photos/web/coach-client-plan.webp "Plan before you coach: reviewing the session with the client. Photo: Vitaly Gariev, Pexels")

### 1. The coach's workflow

1. Collect client and session data before programming.
2. Write the session objective in one sentence.
3. Choose exercises that fit the phase, the goal and how ready the client is.
4. Build the session in the set order.
5. Record sets, reps, tempo, rest, load and key notes.
6. After the session, review it and log how the client responded.

### 2. Data you need before you build the session

Do not start programming until these are clear:

| # | Item | What to collect |
| --- | --- | --- |
| 1 | Client details | Name, age, contact |
| 2 | Main goal | Fat loss, fitness, muscle, strength, performance, mobility, return to training |
| 3 | Training age | Beginner, intermediate, advanced |
| 4 | Medical and injury notes | Pain, limits, surgeries, medicine, doctor's restrictions |
| 5 | Assessment findings | Movement quality, posture, mobility, stability, strength differences |
| 6 | Equipment | What you can actually use in this session |
| 7 | Duration | 30, 45, 60 or 90 minutes |
| 8 | Phase or focus | The chosen phase or priority for the day |
| 9 | Weekly frequency | How many sessions the client does this week |
| 10 | Session objective | One clear outcome for this session |

### 3. The session, section by section

Each section needs a purpose, not just exercises.

| Section | Purpose | How |
| --- | --- | --- |
| **Warm-up and flexibility** | Prepare tissue, range of motion and the main pattern | Foam roll if needed, mobility, activation, rehearse the main movement |
| **Core** | Trunk control before higher-output work | Anti-extension, anti-rotation, anti-side-bend; keep the dose low |
| **Balance** | Single-leg control, slowing down, joint awareness | Use when it fits the client; can be dropped for advanced strength days |
| **Plyometric** | Elasticity, landing skill, power | Only when the client is ready; landing quality over volume |
| **SAQ** | Speed, agility and quickness | For athletes and clients who need movement skill; crisp, low fatigue |
| **Resistance** | Main block for force and adaptation | By pattern: squat, hinge, push, pull, lunge, carry, rotation |
| **Cool-down** | Bring the client down and recover | Breathing, light mobility, short debrief and notes |

### 4. Programming rules

| Rule | In practice |
| --- | --- |
| Match the phase | The method fits the chosen phase or the day's emphasis |
| Balance the patterns | Avoid too much pressing, too much knee work, or no posterior chain, unless planned |
| Realistic volume | The client should finish successful, not destroyed |
| Tempo with a purpose | Tempo is a tool for stability, control, muscle growth or intent |
| Rest with a purpose | Shorter for density and endurance, longer for strength and power |
| Regress before replacing | If a pattern matters, make it easier before removing it |
| Coach the why | One or two key cues per exercise, not ten |

### 5. A sample full session

A general-fitness client in a stabilisation-focused session:

| Section | Exercise | Sets | Reps or time | Tempo | Rest | Note |
| --- | --- | --- | --- | --- | --- | --- |
| Warm-up | Foam roll upper back | 1 | 30 to 45 s | | | Prepare upper-back motion |
| Warm-up | Band glute bridge | 2 | 10 to 12 | 2/1/2 | 30 s | Activation |
| Core | Dead bug | 2 | 8 per side | Slow | 30 s | Ribs down |
| Balance | Single-leg balance reach | 2 | 6 per side | Controlled | 30 s | Own the position |
| Resistance | Squat to box | 2 | 12 | 4/2/1 | 60 s | Movement control |
| Resistance | Suspension row | 2 | 12 | 4/2/1 | 60 s | Posture control |
| Resistance | Dumbbell split squat | 2 | 10 per side | 4/2/1 | 60 s | Stay tall |
| Cool-down | Breathing reset | 1 | 2 min | | | Calm down |`,
    ar: `> **الفكرة في سطر واحد:** اجمع بيانات العميل الأول، وحدد هدف واحد، وبعدين ابني الجلسة بترتيب ثابت.

الترتيب اللي Peak بتستخدمه، مستوحى من تسلسل جلسات NASM:

**إحماء ← كور ← توازن ← بلايومتريك ← SAQ ← مقاومة ← تهدئة**

![مدرب شخصي وعميلة قاعدين جنب بعض على دكة في الجيم وبيراجعوا خطة التمرين على كليب بورد](/photos/web/coach-client-plan.webp "خطط قبل ما تدرّب: مراجعة الجلسة مع العميل. الصورة: Vitaly Gariev، Pexels")

### 1. خطوات شغل المدرب

1. اجمع بيانات العميل والجلسة قبل البرمجة.
2. اكتب هدف الجلسة في جملة واحدة.
3. اختار تمارين مناسبة للمرحلة والهدف وجاهزية العميل.
4. ابني الجلسة بالترتيب الثابت.
5. سجّل المجموعات والعدات والسرعة والراحة والوزن وأهم الملاحظات.
6. بعد الجلسة راجعها وسجّل استجابة العميل.

### 2. البيانات اللي محتاجها قبل ما تبني الجلسة

ماتبدأش البرمجة غير لما دول يكونوا واضحين:

| # | البند | تجمع إيه |
| --- | --- | --- |
| 1 | بيانات العميل | الاسم، السن، رقم التواصل |
| 2 | الهدف الأساسي | خسارة دهون، لياقة، عضل، قوة، أداء، مرونة، رجوع للتمرين |
| 3 | خبرة التمرين | مبتدئ، متوسط، متقدم |
| 4 | ملاحظات طبية وإصابات | ألم، قيود، عمليات، أدوية، تعليمات الدكتور |
| 5 | نتايج التقييم | جودة الحركة، الـ posture، المرونة، الثبات، فروق القوة |
| 6 | الأدوات | اللي تقدر تستخدمه فعلًا في الجلسة دي |
| 7 | مدة الجلسة | 30 أو 45 أو 60 أو 90 دقيقة |
| 8 | المرحلة أو التركيز | المرحلة أو الأولوية بتاعة اليوم |
| 9 | عدد الجلسات في الأسبوع | العميل بيتمرن كام مرة الأسبوع ده |
| 10 | هدف الجلسة | نتيجة واحدة واضحة للجلسة دي |

### 3. الجلسة جزء جزء

كل جزء لازم يبقى له هدف، مش مجرد تمارين.

| الجزء | الهدف | إزاي |
| --- | --- | --- |
| **إحماء ومرونة** | تجهيز الأنسجة ومدى الحركة والنمط الأساسي | فوم رولر لو محتاج، مرونة، تفعيل، تجربة الحركة الأساسية |
| **كور** | التحكم في الجذع قبل الشغل الأعلى | ضد الفرد، ضد اللف، ضد الميل الجانبي؛ جرعة قليلة |
| **توازن** | تحكم على رجل واحدة، التهدئة، إحساس المفاصل | لما يناسب العميل؛ ممكن يتشال في أيام القوة للمتقدمين |
| **بلايومتريك** | مرونة الأوتار، مهارة الهبوط، القوة | بس لما العميل يكون جاهز؛ جودة الهبوط قبل الكمية |
| **SAQ** | سرعة ورشاقة وخفة | للرياضيين واللي محتاجين مهارة حركة؛ سريع وتعب قليل |
| **مقاومة** | الجزء الأساسي للقوة والتكيّف | حسب النمط: squat، hinge، push، pull، lunge، carry، rotation |
| **تهدئة** | تهدية العميل والتعافي | تنفس، مرونة خفيفة، كلام سريع وملاحظات |

### 4. قواعد البرمجة

| القاعدة | في التطبيق |
| --- | --- |
| على قد المرحلة | الطريقة مناسبة للمرحلة أو تركيز اليوم |
| وازن الأنماط | تجنب دفع كتير، أو شغل ركبة كتير، أو من غير posterior chain، إلا لو مقصود |
| حجم واقعي | العميل يخلص ناجح، مش مدمّر |
| سرعة ليها هدف | السرعة أداة للثبات أو التحكم أو العضل أو النية |
| راحة ليها هدف | أقصر للكثافة والتحمل، أطول للقوة والقدرة |
| سهّل قبل ما تشيل | لو النمط مهم، سهّله قبل ما تلغيه |
| اشرح السبب | تنبيه أو اتنين لكل تمرين، مش عشرة |

### 5. مثال لجلسة كاملة

عميل لياقة عامة في جلسة تركيزها الثبات:

| الجزء | التمرين | مجموعات | عدات أو وقت | السرعة | راحة | ملاحظة |
| --- | --- | --- | --- | --- | --- | --- |
| إحماء | فوم رولر لأعلى الضهر | 1 | 30 لـ 45 ث | | | تجهيز حركة أعلى الضهر |
| إحماء | Glute bridge بالأستيك | 2 | 10 لـ 12 | 2/1/2 | 30 ث | تفعيل |
| كور | Dead bug | 2 | 8 لكل جنب | بطيء | 30 ث | الضلوع لتحت |
| توازن | توازن على رجل مع مدّ | 2 | 6 لكل جنب | متحكم | 30 ث | اثبت في الوضع |
| مقاومة | سكوات على بوكس | 2 | 12 | 4/2/1 | 60 ث | تحكم في الحركة |
| مقاومة | Suspension row | 2 | 12 | 4/2/1 | 60 ث | تحكم في الـ posture |
| مقاومة | Split squat بالدمبل | 2 | 10 لكل جنب | 4/2/1 | 60 ث | خليك مفرود |
| تهدئة | تنفس | 1 | دقيقتين | | | تهدئة |`,
  },
  image: "/photos/web/coach-client-plan.webp",
  imageAlt: {
    en: "A personal trainer in a grey T-shirt and a client in a pink top sit on a gym bench, looking together at a training plan on his clipboard.",
    ar: "مدرب شخصي لابس تيشيرت رمادي وعميلة لابسة توب بمبي قاعدين على دكة في الجيم، وبيبصوا مع بعض على خطة التمرين في الكليب بورد.",
  },
  imageCredit: pexels("Vitaly Gariev"),
  imageCreditUrl: "https://www.pexels.com/photo/personal-trainer-guiding-client-in-gym-setting-39219680/",
  link: "",
  author: "Kamal El-Azab",
  date: "2026-04-12",
  exam: exam({
    passMark: 70,
    maxAttempts: 0,
    questions: [
      {
        id: "order",
        type: "ordering",
        text: { en: "Put the session sections in the right order.", ar: "رتّب أجزاء الجلسة بالترتيب الصح." },
        points: 3,
        seconds: 90,
        options: [opt("warm", "Warm-up", "إحماء"), opt("core", "Core", "كور"), opt("balance", "Balance", "توازن"), opt("plyo", "Plyometric", "بلايومتريك"), opt("saq", "SAQ", "SAQ"), opt("res", "Resistance", "مقاومة"), opt("cool", "Cool-down", "تهدئة")],
      },
      {
        id: "first",
        type: "single",
        text: { en: "What should a coach do before programming?", ar: "المدرب يعمل إيه قبل البرمجة؟" },
        points: 1,
        seconds: 30,
        options: [opt("a", "Pick favourite exercises", "يختار تمارينه المفضلة"), opt("b", "Collect client and session data", "يجمع بيانات العميل والجلسة"), opt("c", "Start with the heaviest lift", "يبدأ بأتقل تمرين")],
        correct: ["b"],
      },
      {
        id: "objective",
        type: "truefalse",
        text: { en: "The session objective should be written in one sentence.", ar: "هدف الجلسة لازم يتكتب في جملة واحدة." },
        points: 1,
        seconds: 20,
        correct: tf(true),
      },
      {
        id: "plyo",
        type: "single",
        text: { en: "In the plyometric section, what comes first?", ar: "في جزء البلايومتريك، إيه الأولوية؟" },
        points: 1,
        seconds: 30,
        options: [opt("a", "Volume", "الكمية"), opt("b", "Landing quality and intent", "جودة الهبوط والنية"), opt("c", "Speed of the session", "سرعة الجلسة")],
        correct: ["b"],
      },
      {
        id: "regress",
        type: "single",
        text: { en: "An important pattern is too hard for the client. What is the rule?", ar: "نمط مهم صعب على العميل. القاعدة إيه؟" },
        points: 1,
        seconds: 30,
        options: [opt("a", "Delete it", "تشيله"), opt("b", "Regress it before replacing it", "تسهّله قبل ما تلغيه"), opt("c", "Do it with more load", "تعمله بوزن أكتر")],
        correct: ["b"],
      },
      {
        id: "cues",
        type: "numeric",
        text: { en: "At most, how many key cues per exercise does the guide recommend?", ar: "الدليل بينصح بكام تنبيه أساسي كحد أقصى لكل تمرين؟" },
        points: 1,
        seconds: 30,
        answer: 2,
        tolerance: 0,
      },
    ],
  }),
};

// ---------- Power training ----------

const power: ArticleSeed = {
  id: "power-training-contrast-pap",
  kind: "article",
  topic: "training",
  title: { en: "Power training: contrast training and PAP", ar: "تدريب القدرة: الـ Contrast Training والـ PAP" },
  summary: {
    en: "Why your strongest athlete may not be your most explosive, and how heavy-then-explosive pairs build real power.",
    ar: "ليه أقوى لاعب عندك ممكن مايكونش أكتر واحد انفجاري، وإزاي الدمج بين التقيل والمتفجر بيبني قدرة حقيقية.",
  },
  body: {
    en: `> **The idea in one line:** power = force × velocity. A strong athlete who moves slowly has high force and low power. Train both.

### The problem every coach walks past

Your athlete back squats 140 kg, but in the match looks slow and late. The problem is not strength. **Strength and power are different qualities**, and training one does not automatically train the other.

![A woman jumps onto a wooden box in an industrial-style gym while a coach watches](/photos/web/box-jump-coach.webp "A box jump: the explosive half of a contrast pair. Photo: cottonbro studio, Pexels")

### Three terms to keep apart

| Term | Meaning |
| --- | --- |
| **Strength** | The most force a muscle can produce in one effort (1RM). High force, almost no speed |
| **Power** | Force × velocity. Peak power comes at moderate force and moderate speed, not at maximum force |
| **Rate of force development (RFD)** | How fast force builds from zero. Most sport actions last 50 to 250 ms |

### The RFD gap

Reaching maximal strength takes **400 to 600 ms**. Sprints, jumps and changes of direction are over in **50 to 250 ms**. An athlete with a big 1RM but poor RFD never shows that strength in a game: the window closes first.

> **In practice:** do not judge explosiveness by the squat. Test countermovement jump height, approach jump or a 10 m sprint.

| | Strength training | Power training |
| --- | --- | --- |
| Intent | Lift the most load | Move the load fast |
| Load | 85 to 100% 1RM | 30 to 70% 1RM |
| Speed | Low | High, maximum intent every rep |
| Main adaptation | Neural drive and muscle size | RFD and motor-unit synchronisation |
| Sport transfer | Maximum force | Jumps, sprints, changes of direction |

### PAP: post-activation potentiation

After a heavy set, the nervous system and muscles can produce force faster for the next few minutes. Heavy loading makes the muscle more sensitive to calcium, so the same nerve signal gives a faster, stronger contraction.

PAP and fatigue exist together after a heavy set. Too early and fatigue wins; too late and the boost is gone. **The useful window is about 3 to 9 minutes after the heavy set.**

### Contrast training

A heavy strength exercise is paired with an explosive exercise that uses **the same movement pattern**. The heavy set creates PAP, the rest clears fatigue, the explosive set uses the boost.

| Pattern | Strength exercise | Explosive exercise |
| --- | --- | --- |
| Knee dominant | Back squat 80 to 85% | Countermovement or box jump |
| Hip dominant | Romanian deadlift 80 to 85% | Broad jump |
| Horizontal push | Bench press 80 to 85% | Medicine ball chest pass |
| Full body | Trap bar deadlift 80 to 85% | Box jump with step-down |

> **Critical rule:** the explosive exercise must match the strength exercise. Bench press followed by a squat jump loses the PAP effect.

### Three ready protocols

| | Protocol 1: beginner, lower body | Protocol 2: intermediate, lower body | Protocol 3: upper body push |
| --- | --- | --- | --- |
| Strength set | Back squat, 75 to 80%, 4 reps | Back squat, 82 to 85%, 3 fast reps | Bench press, 80 to 85%, 3 reps |
| Rest | 3 to 4 min, keep moving lightly | 4 to 5 min | 4 min |
| Explosive set | Box jump, 3 reps, full reset | Countermovement jump, 4 reps, record height | Medicine ball chest pass, 4 reps |
| Rest between pairs | 2 to 3 min | 3 min | |
| Pairs | 3 | 3 to 4 | 3 |

**Programming:** 2 to 3 sessions a week in the strength and power block, never on a testing or match day. Start at 75% and add 2 to 3% a week while jump quality stays high. If jump height drops during the session, reduce the load or add rest.

### Say this on the floor

- "Strength is the engine. Power is the throttle. Today we train the throttle."
- "Every explosive rep: maximum intent."
- "If the jump does not feel higher, the rest was not enough. Add 90 seconds."

> **Bottom line:** track jump height or sprint time, not the weight on the bar.`,
    ar: `> **الفكرة في سطر واحد:** القدرة = القوة × السرعة. لاعب قوي بيتحرك ببطء عنده قوة عالية وقدرة واطية. درّب الاتنين.

### المشكلة اللي مدربين كتير بيعدّوا عليها

لاعبك بيشيل 140 كيلو back squat، بس في الماتش شكله بطيء ومتأخر. المشكلة مش في القوة. **القوة والقدرة حاجتين مختلفتين**، وتدريب واحدة مش بيدرّب التانية أوتوماتيك.

![ست بتنط على بوكس خشب في جيم بطابع صناعي والمدرب بيتفرج](/photos/web/box-jump-coach.webp "الـ box jump: النص المتفجر من الـ contrast pair. الصورة: cottonbro studio، Pexels")

### تلات مصطلحات لازم تفرّق بينهم

| المصطلح | معناه |
| --- | --- |
| **القوة القصوى** | أقصى قوة العضلة تقدر تطلعها مرة واحدة (1RM). قوة عالية وسرعة تقريبًا صفر |
| **القدرة (Power)** | القوة × السرعة. أعلى قدرة بتيجي عند قوة متوسطة وسرعة متوسطة، مش عند أقصى قوة |
| **معدل تطور القوة (RFD)** | سرعة بناء القوة من الصفر. أغلب الحركات الرياضية بتخلص في 50 لـ 250 ملّي ثانية |

### فجوة الـ RFD

الوصول لأقصى قوة بياخد **400 لـ 600 ملّي ثانية**. والجري والنط وتغيير الاتجاه بيخلصوا في **50 لـ 250 ملّي ثانية**. لاعب عنده 1RM كبير بس RFD ضعيف عمره ما هيطلّع قوته في الماتش: النافذة بتقفل الأول.

> **في التطبيق:** ماتحكمش على انفجارية اللاعب من السكوات. قيس الـ countermovement jump أو الـ approach jump أو جري 10 متر.

| | تدريب القوة | تدريب القدرة |
| --- | --- | --- |
| النية | تشيل أتقل وزن | تحرّك الوزن بسرعة |
| الوزن | 85 لـ 100% من الـ 1RM | 30 لـ 70% من الـ 1RM |
| السرعة | واطية | عالية، أقصى نية في كل عدة |
| التكيّف الأساسي | الإشارة العصبية وحجم العضلة | الـ RFD وتزامن الوحدات الحركية |
| النقل للرياضة | أقصى قوة | النط والجري وتغيير الاتجاه |

### الـ PAP

بعد مجموعة تقيلة، الجهاز العصبي والعضلات بيقدروا يطلّعوا قوة أسرع في الدقايق اللي بعدها. الحمل التقيل بيخلي العضلة أحسّاسية للكالسيوم، فنفس الإشارة العصبية بتدي انقباض أسرع وأقوى.

الـ PAP والتعب موجودين مع بعض بعد المجموعة التقيلة. بدري قوي التعب بيكسب، ومتأخر قوي التأثير بيروح. **النافذة المفيدة حوالي 3 لـ 9 دقايق بعد المجموعة التقيلة.**

### الـ Contrast Training

تمرين قوة تقيل مع تمرين متفجر **بنفس نمط الحركة**. المجموعة التقيلة بتعمل الـ PAP، والراحة بتشيل التعب، والمتفجر بيحصد التأثير.

| النمط | تمرين القوة | التمرين المتفجر |
| --- | --- | --- |
| ركبة | Back squat من 80 لـ 85% | Countermovement أو box jump |
| حوض | Romanian deadlift من 80 لـ 85% | Broad jump |
| دفع أفقي | Bench press من 80 لـ 85% | رمية كرة طبية من الصدر |
| الجسم كله | Trap bar deadlift من 80 لـ 85% | Box jump مع نزول خطوة |

> **قاعدة أساسية:** التمرين المتفجر لازم يشبه تمرين القوة. bench press وبعده squat jump بيضيّع تأثير الـ PAP.

### تلات بروتوكولات جاهزة

| | بروتوكول 1: مبتدئ، الرجلين | بروتوكول 2: متوسط، الرجلين | بروتوكول 3: دفع للجزء العلوي |
| --- | --- | --- | --- |
| مجموعة القوة | Back squat، من 75 لـ 80%، 4 عدات | Back squat، من 82 لـ 85%، 3 عدات سريعة | Bench press، من 80 لـ 85%، 3 عدات |
| الراحة | 3 لـ 4 دقايق، يفضل يتحرك خفيف | 4 لـ 5 دقايق | 4 دقايق |
| المجموعة المتفجرة | Box jump، 3 عدات، رجوع كامل | Countermovement jump، 4 عدات، سجّل الارتفاع | رمية كرة طبية، 4 عدات |
| راحة بين الأزواج | 2 لـ 3 دقايق | 3 دقايق | |
| عدد الأزواج | 3 | 3 لـ 4 | 3 |

**البرمجة:** 2 لـ 3 جلسات في الأسبوع في مرحلة القوة والقدرة، وأبدًا مش يوم اختبار أو ماتش. ابدأ من 75% وزوّد 2 لـ 3% كل أسبوع طول ما جودة النط عالية. لو ارتفاع النط نزل خلال الجلسة، قلّل الوزن أو زوّد الراحة.

### قول ده في الملعب

- "القوة هي الموتور. والقدرة هي دواسة البنزين. النهارده بندرّب الدواسة."
- "كل عدة متفجرة: بكل ما عندك."
- "لو النطة ماحستهاش أعلى، الراحة مكانتش كفاية. زوّد دقيقة ونص."

> **الخلاصة:** تابع ارتفاع النط أو زمن الجري، مش الوزن اللي على البار.`,
  },
  image: "/photos/web/box-jump-coach.webp",
  imageAlt: {
    en: "In an industrial-style gym, a woman in black leggings jumps onto a wooden plyo box, knees tucked, while a coach stands watching on the right.",
    ar: "في جيم بطابع صناعي، ست لابسة ليجن أسود بتنط على بوكس خشب وركبها مضمومة، والمدرب واقف على اليمين بيتفرج.",
  },
  imageCredit: pexels("cottonbro studio"),
  imageCreditUrl: "https://www.pexels.com/photo/man-and-woman-practicing-plyometrics-7688862/",
  link: "",
  author: "Kamal El-Azab",
  date: "2026-10-23",
  exam: exam({
    passMark: 70,
    maxAttempts: 0,
    questions: [
      {
        id: "formula",
        type: "single",
        text: { en: "Power equals:", ar: "القدرة تساوي:" },
        points: 1,
        seconds: 30,
        options: [opt("a", "Force × velocity", "القوة × السرعة"), opt("b", "Force × time", "القوة × الزمن"), opt("c", "Mass × distance", "الكتلة × المسافة")],
        correct: ["a"],
      },
      {
        id: "window",
        type: "single",
        text: { en: "How long do most explosive sport actions last?", ar: "أغلب الحركات الرياضية المتفجرة بتاخد قد إيه؟" },
        points: 1,
        seconds: 30,
        options: [opt("a", "50 to 250 ms", "50 لـ 250 ملّي ثانية"), opt("b", "400 to 600 ms", "400 لـ 600 ملّي ثانية"), opt("c", "1 to 2 seconds", "ثانية لـ ثانيتين")],
        correct: ["a"],
      },
      {
        id: "pap",
        type: "single",
        text: { en: "When is the useful PAP window after the heavy set?", ar: "النافذة المفيدة للـ PAP إمتى بعد المجموعة التقيلة؟" },
        points: 1,
        seconds: 30,
        options: [opt("a", "Straight away, under 1 minute", "على طول، أقل من دقيقة"), opt("b", "About 3 to 9 minutes", "حوالي 3 لـ 9 دقايق"), opt("c", "After 20 minutes", "بعد 20 دقيقة")],
        correct: ["b"],
      },
      {
        id: "pairs",
        type: "matching",
        text: { en: "Match each strength exercise with its explosive partner.", ar: "وصّل كل تمرين قوة بالتمرين المتفجر بتاعه." },
        points: 3,
        seconds: 90,
        pairs: [
          { id: "sq", left: { en: "Back squat", ar: "Back squat" }, right: { en: "Countermovement jump", ar: "Countermovement jump" } },
          { id: "rdl", left: { en: "Romanian deadlift", ar: "Romanian deadlift" }, right: { en: "Broad jump", ar: "Broad jump" } },
          { id: "bp", left: { en: "Bench press", ar: "Bench press" }, right: { en: "Medicine ball chest pass", ar: "رمية كرة طبية من الصدر" } },
        ],
      },
      {
        id: "test",
        type: "truefalse",
        text: { en: "The squat 1RM is the best way to judge how explosive an athlete is.", ar: "الـ 1RM في السكوات أحسن طريقة تحكم بيها على انفجارية اللاعب." },
        points: 1,
        seconds: 20,
        correct: tf(false),
      },
      {
        id: "load",
        type: "single",
        text: { en: "What load range is typical for power training?", ar: "الوزن المعتاد في تدريب القدرة؟" },
        points: 1,
        seconds: 30,
        options: [opt("a", "30 to 70% 1RM", "30 لـ 70% من الـ 1RM"), opt("b", "85 to 100% 1RM", "85 لـ 100% من الـ 1RM"), opt("c", "Bodyweight only", "وزن الجسم بس")],
        correct: ["a"],
      },
    ],
  }),
};

// ---------- Reaction training ----------

const reaction: ArticleSeed = {
  id: "reaction-training-decision-speed",
  kind: "article",
  topic: "training",
  title: { en: "Reaction training: why the slower athlete gets there first", ar: "تدريب رد الفعل: ليه اللاعب الأبطأ بيوصل الأول" },
  summary: {
    en: "Reaction time has a ceiling. Reading the game, anticipating and deciding do not. How to coach the part you can change.",
    ar: "زمن رد الفعل ليه سقف. قراءة اللعب والتوقع واتخاذ القرار ملهمش سقف. إزاي تدرّب الجزء اللي تقدر تغيّره.",
  },
  body: {
    en: `> **The idea in one line:** reaction time has a ceiling. Decision-making speed and anticipation do not. Coach the part you can move.

There is a player who is 0.1 seconds slower than everyone off the line, and still gets to the ball first every time. They are not reacting faster. **They read the situation earlier.**

![Two young football players fight for the ball on a grass pitch: the attacker in red tries to dribble past the defender in a blue and white shirt](/photos/web/football-1v1.webp "A 1v1 duel: the defender must read the attacker, not wait for a signal. Photo: Franco Monsalvo, Pexels")

### Two terms people confuse

| Term | Meaning |
| --- | --- |
| **Reaction time** | From the moment a signal appears to the first movement. Mostly neural |
| **Response time** | From the signal until the whole movement is finished: reaction time plus movement time |

> **Coaching note:** a stopwatch on a sprint start measures response time, not reaction time.

### What the science says

Simple reaction time can only improve a little: it depends mostly on nerve speed and is largely genetic. The **perceptual-cognitive side** (reading cues, anticipating, deciding) is highly trainable. In a game the question is rarely "how fast can you twitch?" but "how early did you know where the ball was going?"

### The chain that decides who is faster

| Stage | What happens | How to train it |
| --- | --- | --- |
| **Perception** | The eyes pick up cues: body shape, hips, ball, defender | Vary what the athlete sees; make them scan |
| **Anticipation** | The brain predicts the most likely outcome | Video reading, pattern exposure |
| **Decision** | Choose one answer from several options | Multi-option drills, not single-signal drills |
| **Execution** | The body moves | Mechanics, agility, change of direction |

> **Take-home:** if your drill has only one right answer, you are training execution, not decision-making.

### Open and closed skills

| | Closed skill | Open skill |
| --- | --- | --- |
| Environment | Stable, predictable | Changing, unpredictable |
| Trigger | Self-paced or known | Opponent or ball |
| Examples | Powerlifting, bowling, free throw | Football, basketball, combat sports, tennis |
| Priority | Execution and consistency | Perception, anticipation, decision |

### The drills

**Drill 1: video reading.** Pause a clip of a player about to pass, shoot or change direction. The athlete predicts the direction. Pause earlier to make it harder, then move to a live partner.

**Drill 2: 1v1 reactive agility.** Two players face each other in a small grid. The defender moves off the attacker's movement, not off a whistle. Add a ball, a second attacker, or a smaller grid.

**Drill 3: multi-cue colours or numbers.** Each cue means a movement (red = shuffle left, blue = drop step, 3 = sprint). Call two cues so the athlete must choose. Add a false cue they must ignore.

### Progress through the season

- **Early:** closed, coach-cued reps for clean mechanics.
- **Middle:** add one read (colour, video, one opponent).
- **Late and in season:** open and live. The player moves off the game, not off you.

### Say this on the floor

- "Don't wait for the move. Read it."
- "Eyes on the hips, not the ball."
- "Decide early, commit fully."`,
    ar: `> **الفكرة في سطر واحد:** زمن رد الفعل ليه سقف. سرعة القرار والتوقع ملهمش سقف. درّب الجزء اللي تقدر تغيّره.

فيه لاعب أبطأ من الكل بـ 0.1 ثانية في الانطلاق، ومع ذلك بيوصل للكورة الأول كل مرة. هو مش بيرد أسرع. **هو بيقرا الموقف بدري.**

![اتنين لاعبين كورة صغيرين بيتنافسوا على الكورة في ملعب نجيلة: المهاجم بالأحمر بيحاول يعدّي المدافع اللي لابس أبيض وأزرق](/photos/web/football-1v1.webp "مواجهة فرد ضد فرد: المدافع لازم يقرا المهاجم، مش يستنى إشارة. الصورة: Franco Monsalvo، Pexels")

### مصطلحين ناس كتير بتخلط بينهم

| المصطلح | معناه |
| --- | --- |
| **زمن رد الفعل** | من لحظة ظهور الإشارة لأول حركة. عصبي في الأساس |
| **زمن الاستجابة** | من الإشارة لحد ما الحركة كلها تخلص: رد الفعل + زمن الحركة |

> **ملاحظة للمدرب:** لما تقيس انطلاق اللاعب بالساعة، إنت بتقيس زمن الاستجابة مش رد الفعل.

### العلم بيقول إيه

رد الفعل البسيط بيتحسن شوية بس: بيعتمد أساسًا على سرعة الأعصاب وجزء كبير منه وراثي. لكن **الجانب الإدراكي** (قراءة الإشارات، التوقع، القرار) قابل للتدريب جدًا. في الماتش السؤال نادرًا ما بيكون "بتتحرك بسرعة قد إيه؟"، السؤال هو "عرفت بدري قد إيه الكورة رايحة فين؟"

### السلسلة اللي بتحدد مين الأسرع

| المرحلة | بيحصل إيه | تدرّبها إزاي |
| --- | --- | --- |
| **الإدراك** | العين بتلقط الإشارات: شكل الجسم، الوسط، الكورة، المدافع | غيّر اللي اللاعب بيشوفه؛ خليه يمسح الملعب |
| **التوقع** | المخ بيتوقع النتيجة الأقرب | قراءة فيديو، التعرض للأنماط |
| **القرار** | اختيار إجابة من كذا اختيار | تمارين فيها كذا اختيار، مش إشارة واحدة |
| **التنفيذ** | الجسم بيتحرك | ميكانيكا، رشاقة، تغيير اتجاه |

> **الخلاصة:** لو التمرين ليه إجابة صح واحدة بس، إنت بتدرّب التنفيذ مش القرار.

### مهارات مفتوحة ومقفولة

| | مهارة مقفولة | مهارة مفتوحة |
| --- | --- | --- |
| البيئة | ثابتة ومتوقعة | متغيرة ومش متوقعة |
| المحفّز | اللاعب نفسه أو معروف | الخصم أو الكورة |
| أمثلة | رفع الأثقال، البولينج، الرمية الحرة | كورة القدم، السلة، الرياضات القتالية، التنس |
| الأولوية | التنفيذ والثبات | الإدراك والتوقع والقرار |

### التمارين

**تمرين 1: قراءة فيديو.** وقّف كليب للاعب على وشك يمرر أو يشوط أو يغيّر اتجاهه. اللاعب يتوقع الاتجاه. وقّف بدري عشان تصعّبها، وبعدين انقلها لزميل حقيقي.

**تمرين 2: رشاقة فرد ضد فرد.** لاعبين قصاد بعض في مربع صغير. المدافع بيتحرك حسب حركة المهاجم، مش حسب صفارة. زوّد كورة، أو مهاجم تاني، أو صغّر المربع.

**تمرين 3: ألوان أو أرقام.** كل إشارة ليها حركة (أحمر = شمال جانبي، أزرق = drop step، 3 = جري لقدام). نادي إشارتين عشان اللاعب يختار. زوّد إشارة غلط لازم يتجاهلها.

### التدرج خلال الموسم

- **البداية:** تمارين مقفولة بإشارة المدرب عشان الميكانيكا تبقى نضيفة.
- **النص:** زوّد قراءة واحدة (لون، فيديو، خصم واحد).
- **الآخر وجوه الموسم:** مفتوح ولايف. اللاعب يتحرك حسب اللعب، مش حسبك.

### قول ده في الملعب

- "ماتستناش الحركة. اقراها."
- "عينك على الوسط، مش على الكورة."
- "قرّر بدري والتزم بالقرار."`,
  },
  image: "/photos/web/football-1v1.webp",
  imageAlt: {
    en: "Two young footballers contest the ball on a grass pitch: an attacker in a red shirt dribbles while a defender in a white and blue shirt reaches a leg to block him.",
    ar: "لاعبين كورة صغيرين بيتنافسوا على الكورة في ملعب نجيلة: مهاجم بتيشيرت أحمر بيراوغ ومدافع بتيشيرت أبيض وأزرق بيمد رجله يقفله.",
  },
  imageCredit: pexels("Franco Monsalvo"),
  imageCreditUrl: "https://www.pexels.com/photo/intense-soccer-match-between-competing-players-32157833/",
  link: "",
  author: "Kamal El-Azab",
  date: "2026-10-23",
  exam: exam({
    passMark: 70,
    maxAttempts: 0,
    questions: [
      {
        id: "stopwatch",
        type: "single",
        text: { en: "A stopwatch on a sprint start measures:", ar: "الساعة في انطلاق الجري بتقيس:" },
        points: 1,
        seconds: 30,
        options: [opt("a", "Reaction time", "زمن رد الفعل"), opt("b", "Response time", "زمن الاستجابة"), opt("c", "Decision time only", "زمن القرار بس")],
        correct: ["b"],
      },
      {
        id: "ceiling",
        type: "truefalse",
        text: { en: "Simple reaction time can be improved a lot with training.", ar: "رد الفعل البسيط ممكن يتحسن كتير بالتدريب." },
        points: 1,
        seconds: 20,
        correct: tf(false),
      },
      {
        id: "chain",
        type: "ordering",
        text: { en: "Put the stages of a reactive action in order.", ar: "رتّب مراحل الحركة الارتدادية." },
        points: 2,
        seconds: 60,
        options: [opt("p", "Perception", "الإدراك"), opt("a", "Anticipation", "التوقع"), opt("d", "Decision", "القرار"), opt("e", "Execution", "التنفيذ")],
      },
      {
        id: "open",
        type: "multiple",
        text: { en: "Which are open-skill sports? Choose all that apply.", ar: "أنهي رياضات مهارة مفتوحة؟ اختار كل الصح." },
        points: 2,
        seconds: 45,
        options: [opt("a", "Football", "كورة القدم"), opt("b", "Powerlifting", "رفع الأثقال"), opt("c", "Tennis", "التنس"), opt("d", "Basketball", "السلة"), opt("e", "Bowling", "البولينج")],
        correct: ["a", "c", "d"],
      },
      {
        id: "oneanswer",
        type: "single",
        text: { en: "A drill with only one possible right answer mostly trains:", ar: "تمرين ليه إجابة صح واحدة بس بيدرّب أساسًا:" },
        points: 1,
        seconds: 30,
        options: [opt("a", "Execution", "التنفيذ"), opt("b", "Decision-making", "القرار"), opt("c", "Anticipation", "التوقع")],
        correct: ["a"],
      },
      {
        id: "eyes",
        type: "single",
        text: { en: "In a 1v1, where should the defender look?", ar: "في الفرد ضد فرد، المدافع يبص فين؟" },
        points: 1,
        seconds: 30,
        options: [opt("a", "At the ball", "على الكورة"), opt("b", "At the hips", "على الوسط"), opt("c", "At the coach", "على المدرب")],
        correct: ["b"],
      },
    ],
  }),
};

// ---------- Speed and sprinting ----------

const speed: ArticleSeed = {
  id: "speed-sprinting-stride-length-rate-contact",
  kind: "article",
  topic: "training",
  title: { en: "Speed and sprinting: stride length, stride rate and ground contact", ar: "السرعة والجري: طول الخطوة، معدل الخطوة، وزمن ملامسة الأرض" },
  summary: {
    en: "Speed = stride length × stride rate. The phases of a sprint, the three numbers that limit speed, and how to train each one.",
    ar: "السرعة = طول الخطوة × معدل الخطوة. مراحل الجري السريع، والتلات أرقام اللي بتحدد السرعة، وإزاي تدرّب كل واحد.",
  },
  body: {
    en: `> **The idea in one line:** speed (m/s) = stride length (m) × stride rate (strides per second). Ground contact time is the gateway to both.

Speed is the ability to move the body as fast as possible. In a straight line it depends on two things: **how long each stride is** and **how many strides happen per second**. Both can be trained.

![Young sprinters drive out of the starting blocks on a red track, numbered bibs on their hips](/photos/web/sprint-start.webp "The acceleration phase: forward lean and strong horizontal push. Photo: zheng liang, Pexels")

### The phases of a sprint

| Phase | Distance | Main focus | Posture |
| --- | --- | --- | --- |
| **Acceleration** | 0 to 30 m | Push horizontally, step over | Forward lean, shins about 45° |
| **Transition** | 30 to 60 m | Gradually more upright, stride lengthens | Rising gradually |
| **Maximum velocity** | 60 to 80 m | Push vertically, best stride rate, shortest contact | Fully upright |
| **Speed endurance** | 80 to 100 m and more | Keep mechanics under fatigue | Upright, slight fade |

During maximum-speed running, the flight phase (both feet off the ground) is about 60 to 65% of each stride.

### The three numbers that decide speed

| | What it is | Elite sprinters |
| --- | --- | --- |
| **Stride length** | Distance from one foot contact to the next contact of the same foot | About 2.3 to 2.6 m |
| **Stride rate** | Strides per second, driven by the nervous system | About 4.5 to 5.0 per second |
| **Ground contact time** | How long the foot stays on the ground each step | About 0.08 to 0.10 s (recreational: 0.18 to 0.30 s) |

### Stride length

Stride length comes from pushing big forces into the ground in a very short time. It depends on lower-body strength and power, hip range of motion, horizontal force, limb length, reactive strength and shin angle at contact.

> **Careful:** the longest stride is not the best. Overstriding (the foot landing far in front of the body) brakes the athlete and slows them down.

### Stride rate

Stride rate is mainly a nervous-system quality: how fast the limbs can cycle. It responds to high-speed sprinting, resisted and assisted sprints, and plyometrics that build elastic stiffness. Stride length and rate trade off: push one too far and the other drops. **Top speed comes from each athlete's best mix of the two.**

### Ground contact time

At top speed the whole push must happen in about 0.08 to 0.10 seconds. That needs reactive strength, a stiff "leg spring", fast force development, ankle stiffness and strong hamstrings late in the swing. A shorter contact supports both stride rate and stride length.

### How the three work together

| Situation | Stride length | Stride rate | Contact time | Effect on speed |
| --- | --- | --- | --- | --- |
| Untrained athlete | Short | Low | Long (0.20 s and more) | Low speed |
| Overstriding | Too long | Drops | Increases (braking) | Slower |
| Overstepping | Shortens | High | Short but weak force | Slower |
| Optimised sprinter | 2.3 to 2.6 m | 4.5 to 5.0 per s | 0.08 to 0.10 s | Top speed |

### What to train

| For stride length | For stride rate | For ground contact time |
| --- | --- | --- |
| Back squat, Romanian deadlift | Assisted (overspeed) sprints | Depth jumps |
| Hip thrust progressions | High-knee and fast-arm drills | Jump squats |
| Horizontal bounding | Short sprints of 10 to 30 m at full intent | Olympic lift variations |
| A, B and C skips | Pogo hops for ankle stiffness | Ankle stiffness progressions |
| Resisted sprints (sled, band) | Hurdle hops | Fast reactive bounding |
| Wicket runs | | |

> **Guideline:** run speed sessions at 95 to 100% effort with full recovery between reps (work to rest at least 1 to 20), so the mechanics stay clean. Add true maximum-velocity work after 6 to 10 weeks of strength and acceleration groundwork.`,
    ar: `> **الفكرة في سطر واحد:** السرعة (متر/ثانية) = طول الخطوة (متر) × معدل الخطوة (خطوة في الثانية). وزمن ملامسة الأرض هو المدخل للاتنين.

السرعة هي قدرة الجسم إنه يتحرك أسرع ما يمكن. في الخط المستقيم بتعتمد على حاجتين: **الخطوة طويلة قد إيه** و**كام خطوة في الثانية**. والاتنين بيتدربوا.

![عدّائين صغيرين بينطلقوا من بلوكات البداية على تراك أحمر، والأرقام على وسطهم](/photos/web/sprint-start.webp "مرحلة التسارع: ميل لقدام ودفع أفقي قوي. الصورة: zheng liang، Pexels")

### مراحل الجري السريع

| المرحلة | المسافة | التركيز | وضع الجسم |
| --- | --- | --- | --- |
| **التسارع** | من 0 لـ 30 متر | دفع أفقي | ميل لقدام، القصبة حوالي 45 درجة |
| **الانتقال** | من 30 لـ 60 متر | الجسم بيتعدل تدريجيًا والخطوة بتطول | بيتعدل شوية بشوية |
| **أقصى سرعة** | من 60 لـ 80 متر | دفع رأسي، أحسن معدل خطوة، أقل ملامسة | معتدل تمامًا |
| **تحمّل السرعة** | من 80 لـ 100 متر وأكتر | الحفاظ على الميكانيكا مع التعب | معتدل مع هبوط بسيط |

في الجري بأقصى سرعة، مرحلة الطيران (الرجلين مش على الأرض) بتمثل حوالي 60 لـ 65% من كل خطوة.

### التلات أرقام اللي بتحدد السرعة

| | يعني إيه | العدّائين المحترفين |
| --- | --- | --- |
| **طول الخطوة** | المسافة من ملامسة القدم للملامسة اللي بعدها لنفس القدم | حوالي 2.3 لـ 2.6 متر |
| **معدل الخطوة** | عدد الخطوات في الثانية، والجهاز العصبي هو اللي بيتحكم فيه | حوالي 4.5 لـ 5 في الثانية |
| **زمن الملامسة** | القدم بتفضل على الأرض قد إيه في كل خطوة | حوالي 0.08 لـ 0.10 ثانية (الهواة: 0.18 لـ 0.30) |

### طول الخطوة

طول الخطوة بييجي من دفع قوة كبيرة في الأرض في وقت قصير جدًا. بيعتمد على قوة وقدرة الرجلين، ومدى حركة الحوض، والقوة الأفقية، وطول الأطراف، والقوة الارتدادية، وزاوية القصبة عند الملامسة.

> **خلي بالك:** أطول خطوة مش أحسن خطوة. الـ overstriding (القدم بتنزل بعيد قدام الجسم) بيفرمل اللاعب ويبطّأه.

### معدل الخطوة

معدل الخطوة صفة عصبية في الأساس: الأطراف بتلف بسرعة قد إيه. بيتحسن بالجري بأقصى سرعة، والجري بمقاومة أو بمساعدة، والبلايومتريك اللي بيبني صلابة مرنة. طول الخطوة ومعدلها بيأثروا على بعض: لو زوّدت واحد زيادة، التاني بيقل. **أعلى سرعة بتيجي من أحسن خلطة بين الاتنين لكل لاعب.**

### زمن ملامسة الأرض

في أقصى سرعة الدفع كله لازم يحصل في حوالي 0.08 لـ 0.10 ثانية. ده محتاج قوة ارتدادية، ورجل زي السوستة الصلبة، وتطور قوة سريع، وصلابة في الكاحل، وهامسترنج قوي آخر المرجحة. الملامسة الأقصر بتدعم معدل الخطوة وطولها مع بعض.

### إزاي التلاتة بيشتغلوا مع بعض

| الحالة | طول الخطوة | معدل الخطوة | زمن الملامسة | التأثير على السرعة |
| --- | --- | --- | --- | --- |
| لاعب مش متدرب | قصيرة | واطي | طويل (0.20 ثانية وأكتر) | سرعة واطية |
| Overstriding | طويلة زيادة | بيقل | بيزيد (فرملة) | أبطأ |
| Overstepping | بتقصر | عالي | قصير بس القوة ضعيفة | أبطأ |
| عدّاء مظبوط | 2.3 لـ 2.6 متر | 4.5 لـ 5 في الثانية | 0.08 لـ 0.10 ثانية | أعلى سرعة |

### تدرّب إيه

| لطول الخطوة | لمعدل الخطوة | لزمن الملامسة |
| --- | --- | --- |
| Back squat وRomanian deadlift | جري بمساعدة (overspeed) | Depth jumps |
| تدرج الـ hip thrust | تمارين ركبة عالية ودراع سريع | Jump squats |
| Bounding أفقي | جري قصير 10 لـ 30 متر بأقصى نية | مشتقات الرفعات الأولمبية |
| A وB وC skips | Pogo hops لصلابة الكاحل | تدرج صلابة الكاحل |
| جري بمقاومة (زلاجة، أستيك) | Hurdle hops | Bounding ارتدادي سريع |
| Wicket runs | | |

> **قاعدة:** جلسات السرعة بمجهود 95 لـ 100% وراحة كاملة بين العدات (الشغل للراحة 1 لـ 20 على الأقل)، عشان الميكانيكا تفضل نضيفة. وادخل في شغل أقصى سرعة بعد 6 لـ 10 أسابيع من تأسيس القوة والتسارع.`,
  },
  image: "/photos/web/sprint-start.webp",
  imageAlt: {
    en: "Four young sprinters drive out of starting blocks on a red track, leaning forward with numbered cards beside each lane.",
    ar: "أربع عدّائين صغيرين بينطلقوا من بلوكات البداية على تراك أحمر، مايلين لقدام وجنب كل حارة رقم.",
  },
  imageCredit: pexels("zheng liang"),
  imageCreditUrl: "https://www.pexels.com/photo/sprinters-on-a-running-track-19787364/",
  link: "",
  author: "Kamal El-Azab",
  date: "2026-10-23",
  exam: exam({
    passMark: 70,
    maxAttempts: 0,
    questions: [
      {
        id: "formula",
        type: "single",
        text: { en: "Sprint speed equals:", ar: "سرعة الجري تساوي:" },
        points: 1,
        seconds: 30,
        options: [opt("a", "Stride length × stride rate", "طول الخطوة × معدل الخطوة"), opt("b", "Stride length × contact time", "طول الخطوة × زمن الملامسة"), opt("c", "Force × mass", "القوة × الكتلة")],
        correct: ["a"],
      },
      {
        id: "phases",
        type: "ordering",
        text: { en: "Put the phases of a 100 m sprint in order.", ar: "رتّب مراحل جري الـ 100 متر." },
        points: 2,
        seconds: 60,
        options: [opt("acc", "Acceleration", "التسارع"), opt("tr", "Transition", "الانتقال"), opt("max", "Maximum velocity", "أقصى سرعة"), opt("end", "Speed endurance", "تحمّل السرعة")],
      },
      {
        id: "gct",
        type: "single",
        text: { en: "Typical ground contact time for elite sprinters at top speed:", ar: "زمن الملامسة المعتاد للمحترفين في أقصى سرعة:" },
        points: 1,
        seconds: 30,
        options: [opt("a", "0.08 to 0.10 s", "0.08 لـ 0.10 ثانية"), opt("b", "0.20 to 0.30 s", "0.20 لـ 0.30 ثانية"), opt("c", "0.5 s", "نص ثانية")],
        correct: ["a"],
      },
      {
        id: "overstride",
        type: "truefalse",
        text: { en: "The longest possible stride always gives the highest speed.", ar: "أطول خطوة ممكنة دايمًا بتدي أعلى سرعة." },
        points: 1,
        seconds: 20,
        correct: tf(false),
      },
      {
        id: "train",
        type: "matching",
        text: { en: "Match each quality with a drill that trains it.", ar: "وصّل كل صفة بتمرين بيدرّبها." },
        points: 3,
        seconds: 90,
        pairs: [
          { id: "sl", left: { en: "Stride length", ar: "طول الخطوة" }, right: { en: "Horizontal bounding", ar: "Bounding أفقي" } },
          { id: "sr", left: { en: "Stride rate", ar: "معدل الخطوة" }, right: { en: "Assisted overspeed sprints", ar: "جري بمساعدة overspeed" } },
          { id: "gct", left: { en: "Ground contact time", ar: "زمن الملامسة" }, right: { en: "Depth jumps", ar: "Depth jumps" } },
        ],
      },
      {
        id: "rest",
        type: "single",
        text: { en: "Speed sessions should be run at:", ar: "جلسات السرعة لازم تبقى:" },
        points: 1,
        seconds: 30,
        options: [opt("a", "95 to 100% effort with full recovery", "مجهود 95 لـ 100% مع راحة كاملة"), opt("b", "70% effort with short rests", "مجهود 70% وراحة قصيرة"), opt("c", "As many reps as possible", "أكبر عدد عدات ممكن")],
        correct: ["a"],
      },
    ],
  }),
};

// ---------- Elastic energy and the SSC ----------

const ssc: ArticleSeed = {
  id: "elastic-energy-stretch-shortening-cycle",
  kind: "article",
  topic: "science",
  title: { en: "Elastic energy and the stretch-shortening cycle", ar: "الطاقة المرنة ودورة الإطالة والتقصير (SSC)" },
  summary: {
    en: "The free energy athletes leave on the ground every rep: how the SSC works, fast versus slow, and a 10-week reactive drill plan.",
    ar: "الطاقة المجانية اللي اللاعبين بيسيبوها على الأرض كل عدة: الـ SSC بيشتغل إزاي، السريع والبطيء، وخطة تمارين ارتدادية 10 أسابيع.",
  },
  body: {
    en: `> **The idea in one line:** the SSC is a stretch, store, release sequence. Train it, and you get extra force that costs the athlete nothing.

Every time a foot hits the ground, the muscle and tendon store elastic energy. If the next movement follows fast enough, that energy comes back as extra force on top of what the muscle produces. This is basic biology. The only question is whether your programme captures it.

![An athlete in a white vest skips rope on a red running track, both feet just off the ground](/photos/web/jump-rope-track.webp "Quick, springy ground contacts, like skipping, train the fast SSC. Photo: Yaroslav Shuraev, Pexels")

### How the SSC works: three phases

| Phase | What happens |
| --- | --- |
| **1. Eccentric (stretch)** | Muscle and tendon lengthen fast under load. The tendon stores energy like a spring. Faster, stronger stretches store more |
| **2. Amortisation (transition)** | The switch between stretch and push. The most important phase: too long, and the energy is lost as heat. Fast SSC means under 250 ms |
| **3. Concentric (release)** | The muscle shortens and the stored energy is released with it. Elastic return can be 20 to 50% of total power |

> **The spring:** the tendon is the spring. Stretch it fast, hold it briefly, release it at once. Hold it too long and the spring deflates.

### Fast SSC and slow SSC

| | Fast SSC | Slow SSC |
| --- | --- | --- |
| Contact time | Under 250 ms | Over 250 ms |
| Main elastic structure | Achilles tendon, plantar fascia | Quadriceps and patellar tendon |
| Examples | Sprint stride, pogo jump, ankle bounce | Countermovement jump, broad jump |
| Key tool | Reactive bounce drills | Depth-based plyometrics |
| Limiting factor | Ankle-tendon stiffness and pre-activation | Ability to absorb force eccentrically |

> **For team sports:** football, basketball and other court or field sports need fast SSC first. Countermovement and squat jumps alone will not build the ankle-tendon stiffness they need.

### Two things decide SSC efficiency (not load)

**Tendon stiffness.** A stiffer tendon returns more energy for the same stretch. It improves with frequent reactive drills; changes show in 6 to 8 weeks and mature over 12 weeks or more.

**Pre-activation.** Muscle activity just before the foot lands, which stiffens the spring so it is ready to store energy. Without it, the tendon lands soft and energy leaks as heat. Cue it: "land ready", "stiff ankle".

> **Why more load is not the answer:** a heavier squat does not stiffen the Achilles tendon. Repeated fast ground contacts do. Develop the spring, not just the engine.

### The reactive drill progression

Contact time is the honest marker, not jump height. Measure it when you can.

| Drill | Setup and action | Target | Dose |
| --- | --- | --- | --- |
| **1. Ankle bouncing** | Knees almost straight, bounce from the balls of the feet | Under 300 ms | 3 × 15 s |
| **2. Pogo jumps, two legs** | Continuous jumps, least time on the ground, drive through the ankle | Under 250 ms | 3 × 10 reps |
| **3. Pogo jumps, one leg** | Same on one leg; only after two-leg pogo is steady under 250 ms | Under 250 ms | 3 × 6 to 8 each leg |
| **4. Drop and rebound** | Step off a 20 to 40 cm box, land and rebound at once | Under 200 ms | 3 × 5 reps |

**Weekly plan:** weeks 1 to 2 ankle bouncing; weeks 3 to 6 two-leg pogo; weeks 5 to 8 one-leg pogo; weeks 7 to 10 drop and rebound.

**Frequency and placement:** 2 to 3 times a week, right after the warm-up, never at the end of the session. Rest 60 to 120 seconds between sets: these are neural drills, not conditioning.

### Say this on the floor

- "Stiff ankle. The floor is hot."
- "Quick off the ground. The height looks after itself."
- "Land ready. Set the spring before you touch down."
- "Touch and go. No pause on the ground."`,
    ar: `> **الفكرة في سطر واحد:** الـ SSC هو تمدد ثم تخزين ثم إطلاق. درّبه، وهتاخد قوة زيادة من غير ما اللاعب يدفع تمنها.

كل مرة القدم بتلمس الأرض، العضلة والوتر بيخزنوا طاقة مرنة. لو الحركة اللي بعدها جت بسرعة كفاية، الطاقة دي بترجع كقوة زيادة فوق اللي العضلة بتطلعه. ده علم أحياء أساسي. السؤال بس: هل برنامجك بيستفيد منها؟

![لاعب لابس فانلة بيضا بينط حبل على تراك جري أحمر، ورجليه الاتنين فوق الأرض بشوية](/photos/web/jump-rope-track.webp "ملامسات سريعة ومرنة للأرض، زي نط الحبل، بتدرّب الـ SSC السريع. الصورة: Yaroslav Shuraev، Pexels")

### الـ SSC بيشتغل إزاي: تلات مراحل

| المرحلة | بيحصل إيه |
| --- | --- |
| **1. الإطالة (eccentric)** | العضلة والوتر بيتمدوا بسرعة تحت حمل. الوتر بيخزن طاقة زي السوستة. كل ما التمدد أسرع وأقوى، كل ما الطاقة المخزنة أكتر |
| **2. الانتقال (amortisation)** | اللحظة بين التمدد والدفع. أهم مرحلة: لو طولت، الطاقة بتضيع كحرارة. الـ SSC السريع يعني أقل من 250 ملّي ثانية |
| **3. التقصير (concentric)** | العضلة بتقصر والطاقة المخزنة بتطلع معاها. الرجوع المرن ممكن يبقى 20 لـ 50% من القدرة الكلية |

> **السوستة:** الوتر هو السوستة. اشدها بسرعة، امسكها لحظة، وسيبها على طول. لو مسكتها كتير، السوستة بتفضى.

### SSC سريع وSSC بطيء

| | SSC سريع | SSC بطيء |
| --- | --- | --- |
| زمن الملامسة | أقل من 250 ملّي ثانية | أكتر من 250 ملّي ثانية |
| الجزء المرن الأساسي | وتر أكيليس واللفافة تحت القدم | وتر الركبة والفخذ |
| أمثلة | خطوة الجري، pogo jump، نطة الكاحل | Countermovement jump، broad jump |
| الأداة الأساسية | تمارين ارتدادية | بلايومتريك بالعمق |
| اللي بيحدّه | صلابة الكاحل والوتر والتنشيط المسبق | قدرة امتصاص القوة |

> **للرياضات الجماعية:** كورة القدم والسلة ورياضات الملاعب محتاجة الـ SSC السريع الأول. الـ countermovement jump والـ squat jump لوحدهم مش هيبنوا صلابة الكاحل اللي محتاجينها.

### حاجتين بيحددوا كفاءة الـ SSC (مش الوزن)

**صلابة الوتر.** الوتر الأصلب بيرجّع طاقة أكتر لنفس التمدد. بتتحسن بالتمارين الارتدادية المتكررة؛ التغيير بيبان في 6 لـ 8 أسابيع وبيكمل في 12 أسبوع أو أكتر.

**التنشيط المسبق.** نشاط العضلة قبل ما القدم تنزل بلحظة، وده بيخلي السوستة صلبة وجاهزة تخزن. من غيره الوتر بينزل طري والطاقة بتضيع كحرارة. نبّه عليه: "انزل جاهز"، "كاحل صلب".

> **ليه الوزن الزيادة مش الحل:** سكوات أتقل مش بيصلّب وتر أكيليس. اللي بيصلّبه ملامسات سريعة متكررة للأرض. ابني السوستة، مش الموتور بس.

### تدرج التمارين الارتدادية

زمن الملامسة هو المقياس الحقيقي، مش ارتفاع النطة. قيسه لما تقدر.

| التمرين | الوضع والحركة | الهدف | الجرعة |
| --- | --- | --- | --- |
| **1. نطة الكاحل** | الركب تقريبًا مفرودة، نط من مشط القدم | أقل من 300 ملّي ثانية | 3 × 15 ثانية |
| **2. Pogo بالرجلين** | نط متواصل، أقل وقت على الأرض، الدفع من الكاحل | أقل من 250 ملّي ثانية | 3 × 10 عدات |
| **3. Pogo برجل واحدة** | نفس الحركة على رجل؛ بس بعد ما الـ pogo بالرجلين يثبت تحت 250 | أقل من 250 ملّي ثانية | 3 × 6 لـ 8 لكل رجل |
| **4. نزول وارتداد** | انزل من بوكس 20 لـ 40 سم، المس الأرض وارتد على طول | أقل من 200 ملّي ثانية | 3 × 5 عدات |

**الخطة الأسبوعية:** الأسبوع 1 لـ 2 نطة الكاحل؛ 3 لـ 6 pogo بالرجلين؛ 5 لـ 8 pogo برجل واحدة؛ 7 لـ 10 نزول وارتداد.

**التكرار والمكان:** 2 لـ 3 مرات في الأسبوع، بعد الإحماء على طول، وأبدًا مش في آخر الجلسة. راحة 60 لـ 120 ثانية بين المجموعات: دي تمارين عصبية، مش تحمّل.

### قول ده في الملعب

- "كاحل صلب. الأرض سخنة."
- "اطلع من الأرض بسرعة. الارتفاع هييجي لوحده."
- "انزل جاهز. جهّز السوستة قبل ما تلمس الأرض."
- "المس وامشي. من غير وقفة على الأرض."`,
  },
  image: "/photos/web/jump-rope-track.webp",
  imageAlt: {
    en: "An athlete in a white vest and black shorts skips rope in the middle of a red running track, the rope blurred above his head.",
    ar: "لاعب لابس فانلة بيضا وشورت أسود بينط حبل في نص تراك جري أحمر، والحبل باين مشوّش فوق راسه.",
  },
  imageCredit: pexels("Yaroslav Shuraev"),
  imageCreditUrl: "https://www.pexels.com/photo/man-exercising-with-a-jump-rope-8691690/",
  link: "",
  author: "Kamal El-Azab",
  date: "2026-10-23",
  exam: exam({
    passMark: 70,
    maxAttempts: 0,
    questions: [
      {
        id: "phases",
        type: "ordering",
        text: { en: "Put the three SSC phases in order.", ar: "رتّب مراحل الـ SSC التلاتة." },
        points: 2,
        seconds: 45,
        options: [opt("ecc", "Eccentric (stretch)", "الإطالة"), opt("amo", "Amortisation (transition)", "الانتقال"), opt("con", "Concentric (release)", "التقصير")],
      },
      {
        id: "fast",
        type: "single",
        text: { en: "Fast SSC means a contact time of:", ar: "الـ SSC السريع يعني زمن ملامسة:" },
        points: 1,
        seconds: 30,
        options: [opt("a", "Under 250 ms", "أقل من 250 ملّي ثانية"), opt("b", "Over 250 ms", "أكتر من 250 ملّي ثانية"), opt("c", "About 1 second", "حوالي ثانية")],
        correct: ["a"],
      },
      {
        id: "key",
        type: "multiple",
        text: { en: "Which two things decide SSC efficiency? Choose all that apply.", ar: "أنهي حاجتين بيحددوا كفاءة الـ SSC؟ اختار كل الصح." },
        points: 2,
        seconds: 45,
        options: [opt("a", "Tendon stiffness", "صلابة الوتر"), opt("b", "Load on the bar", "الوزن على البار"), opt("c", "Pre-activation", "التنشيط المسبق"), opt("d", "Body weight", "وزن الجسم")],
        correct: ["a", "c"],
      },
      {
        id: "load",
        type: "truefalse",
        text: { en: "A heavier squat is the best way to stiffen the Achilles tendon.", ar: "سكوات أتقل هو أحسن طريقة لتصليب وتر أكيليس." },
        points: 1,
        seconds: 20,
        correct: tf(false),
      },
      {
        id: "gate",
        type: "single",
        text: { en: "When can an athlete move to single-leg pogo jumps?", ar: "اللاعب ينتقل للـ pogo برجل واحدة إمتى؟" },
        points: 1,
        seconds: 30,
        options: [opt("a", "In the first week", "في أول أسبوع"), opt("b", "When two-leg pogo contact is steady under 250 ms", "لما ملامسة الـ pogo بالرجلين تثبت تحت 250 ملّي ثانية"), opt("c", "When jump height reaches 50 cm", "لما ارتفاع النطة يوصل 50 سم")],
        correct: ["b"],
      },
      {
        id: "place",
        type: "single",
        text: { en: "Where do reactive drills go in the session?", ar: "التمارين الارتدادية مكانها فين في الجلسة؟" },
        points: 1,
        seconds: 30,
        options: [opt("a", "Right after the warm-up", "بعد الإحماء على طول"), opt("b", "At the very end", "في آخر الجلسة"), opt("c", "Between heavy strength sets", "بين مجموعات القوة التقيلة")],
        correct: ["a"],
      },
    ],
  }),
};

// ---------- Tendon force production ----------

const tendon: ArticleSeed = {
  id: "tendon-force-production-3-phase-protocol",
  kind: "article",
  topic: "science",
  title: { en: "Tendon force production: the 3-phase loading protocol", ar: "إنتاج قوة الوتر: بروتوكول التحميل على 3 مراحل" },
  summary: {
    en: "Fast runners have smarter tendons, not just stronger muscles. Isometric, then slow eccentric, then reactive: in that order, over 12 weeks.",
    ar: "العدّائين السريعين عندهم أوتار أذكى، مش عضلات أقوى بس. ثبات، بعدين إطالة بطيئة، بعدين ارتدادي: بالترتيب ده، على 12 أسبوع.",
  },
  body: {
    en: `> **The idea in one line:** train the tendon with the right stimulus in the right order, and you get a faster, more injury-resistant athlete.

The fastest athlete you coach may not have the strongest muscles. They almost certainly have a **stiffer, better-trained Achilles tendon**. Elite sprinters show much higher Achilles stiffness than untrained people, and that is mostly a training adaptation, not just genetics.

![Close-up of an athlete's calves doing a calf raise on the edge of a step in a gym](/photos/web/calf-raise-step.webp "The calf raise on a step: the base exercise of phases 1 and 2. Photo: Amar Preciado, Pexels")

### What the tendon actually does

The tendon is not a rope tying muscle to bone. It is a **spring**: it stores energy when it is loaded and gives it back when the athlete pushes off.

- **Stiffness** is the force per millimetre of stretch. A stiffer tendon stores energy faster, returns more of it and wastes less as heat.
- A healthy tendon returns about **90 to 93%** of the energy it stores, but only if it is stiff enough to finish the cycle within a short ground contact (under 250 ms).

### How the tendon adapts

The tendon remodels: its collagen fibres become thicker, more cross-linked and better aligned under the right load. **Heavy, slow loading drives this best**, which is why the protocol starts with isometric and slow work before reactive drills.

| | Muscle | Tendon |
| --- | --- | --- |
| Measurable change | 2 to 3 weeks | At least 8 to 12 weeks |
| Best stimulus | Many | Heavy, slow loading first |

> **The remodelling equation:** right load + enough rest + 8 to 12 weeks = reorganised collagen = stiffer tendon = faster elastic cycle. A well-trained tendon also tolerates more load and gets injured less.

### The 3-phase protocol

| Phase | Weeks | Exercise | Dose | Move on when |
| --- | --- | --- | --- | --- |
| **1. Isometric** | 1 to 4 | Calf raise hold on a step | 3 to 5 sets × 4 to 5 holds of 30 to 45 s; rest 2 to 3 min | Holds are pain-free at 45 s with real load |
| **2. Slow eccentric** | 3 to 8 | Single-leg calf raise: up on two legs, down on one over 3 s | 3 × 10 to 15; rest 2 min; add load when 15 is easy | 15 loaded reps are pain-free |
| **3. Reactive** | 7 to 12 and beyond | Two-leg pogo, then one-leg pogo, then sprint starts | Pogo 3 × 10; one leg 3 × 6 each; contact under 250 ms (under 200 ms sprinting) | Contact time stays under 250 ms |

**Phase 1 details:** stand with the ball of the foot on a step, lower to a comfortable stretch, push up to mid-range and hold. Start with body weight at an effort of about 5 to 7 out of 10. Isometric holds also calm tendon pain.

**Phase 2 details:** tempo 3 seconds down, 1 second pause at the bottom, 1 second up. This tempo is non-negotiable: a faster descent reduces the stimulus. Eccentric loading gives the tendon the most strain per unit of muscle force.

**Phase 3 details:** reactive work goes at the start of the session after the warm-up, never after heavy strength or conditioning work. Contact time decides progression.

> **The rule you cannot break:** never start phase 3 while phase 2 is still painful or unfinished. You will get no adaptation, or a tendon injury.

### Say this on the floor

- "Three seconds down. Slow is the work." (phase 2)
- "Feel it in the tendon, not the muscle belly." (phase 1)
- "Quick off the ground. The spring only works if you release it." (phase 3)
- "The tendon needs 8 weeks. You can't rush biology."`,
    ar: `> **الفكرة في سطر واحد:** درّب الوتر بالمحفّز الصح وبالترتيب الصح، وهتلاقي لاعب أسرع وأقل إصابات.

أسرع لاعب عندك ممكن مايكونش عنده أقوى عضلات. لكن أكيد عنده **وتر أكيليس أصلب ومتدرب أحسن**. العدّائين المحترفين عندهم صلابة في وتر أكيليس أعلى بكتير من الناس العادية، وده في الأساس نتيجة تدريب، مش وراثة بس.

![لقطة قريبة لسمانة لاعبة بتعمل calf raise على حرف سلمة في الجيم](/photos/web/calf-raise-step.webp "الـ calf raise على السلمة: التمرين الأساسي في المرحلة الأولى والتانية. الصورة: Amar Preciado، Pexels")

### الوتر بيعمل إيه فعلًا

الوتر مش حبل بيربط العضلة بالعضمة. ده **سوستة**: بيخزن طاقة لما يتحمّل، ويرجّعها لما اللاعب يدفع.

- **الصلابة** هي القوة لكل ملّي من التمدد. الوتر الأصلب بيخزن الطاقة أسرع، ويرجّع منها أكتر، ويضيّع أقل كحرارة.
- الوتر السليم بيرجّع حوالي **90 لـ 93%** من الطاقة اللي خزنها، بس لو صلب كفاية يكمّل الدورة في ملامسة قصيرة (أقل من 250 ملّي ثانية).

### الوتر بيتكيّف إزاي

الوتر بيعيد بناء نفسه: ألياف الكولاجين بتتخن وتترابط أكتر وتترص أحسن تحت الحمل الصح. **الحمل التقيل البطيء هو اللي بيعمل كده أحسن حاجة**، وعشان كده البروتوكول بيبدأ بالثبات والشغل البطيء قبل التمارين الارتدادية.

| | العضلة | الوتر |
| --- | --- | --- |
| تغيير ملحوظ | 2 لـ 3 أسابيع | 8 لـ 12 أسبوع على الأقل |
| أحسن محفّز | حاجات كتير | حمل تقيل وبطيء الأول |

> **المعادلة:** حمل صح + راحة كفاية + 8 لـ 12 أسبوع = كولاجين متعاد ترتيبه = وتر أصلب = دورة مرونة أسرع. والوتر المتدرب كويس كمان بيستحمل حمل أكتر وبيتصاب أقل.

### البروتوكول على 3 مراحل

| المرحلة | الأسابيع | التمرين | الجرعة | تنتقل لما |
| --- | --- | --- | --- | --- |
| **1. ثبات** | 1 لـ 4 | ثبات calf raise على سلمة | 3 لـ 5 مجموعات × 4 لـ 5 ثباتات 30 لـ 45 ثانية؛ راحة 2 لـ 3 دقايق | الثبات من غير ألم 45 ثانية بوزن حقيقي |
| **2. إطالة بطيئة** | 3 لـ 8 | Calf raise برجل واحدة: طلوع بالرجلين ونزول بواحدة في 3 ثواني | 3 × 10 لـ 15؛ راحة دقيقتين؛ زوّد وزن لما 15 تبقى سهلة | 15 عدة بوزن من غير ألم |
| **3. ارتدادي** | 7 لـ 12 وأكتر | Pogo بالرجلين، بعدين برجل، بعدين انطلاقات جري | Pogo 3 × 10؛ رجل واحدة 3 × 6 لكل رجل؛ ملامسة أقل من 250 ملّي ثانية (أقل من 200 في الجري) | زمن الملامسة يفضل تحت 250 |

**تفاصيل المرحلة 1:** اقف ومشط رجلك على حرف السلمة، انزل لحد تمدد مريح، اطلع لنص المدى واثبت. ابدأ بوزن الجسم بمجهود حوالي 5 لـ 7 من 10. الثبات كمان بيهدّي ألم الوتر.

**تفاصيل المرحلة 2:** السرعة 3 ثواني نزول، ثانية ثبات تحت، ثانية طلوع. السرعة دي مفيهاش نقاش: النزول الأسرع بيقلل المحفّز. التحميل الـ eccentric بيدي الوتر أكبر شد لكل وحدة قوة عضلة.

**تفاصيل المرحلة 3:** الشغل الارتدادي في أول الجلسة بعد الإحماء، وأبدًا مش بعد قوة تقيلة أو تحمّل. زمن الملامسة هو اللي بيقرر التدرج.

> **القاعدة اللي ماينفعش تكسرها:** ماتبدأش المرحلة 3 طول ما المرحلة 2 لسه فيها ألم أو مخلصتش. يا مش هتلاقي تكيّف، يا هتلاقي إصابة في الوتر.

### قول ده في الملعب

- "تلات ثواني نزول. البطء هو الشغل." (المرحلة 2)
- "حسّه في الوتر، مش في بطن العضلة." (المرحلة 1)
- "اطلع من الأرض بسرعة. السوستة بتشتغل بس لما تسيبها." (المرحلة 3)
- "الوتر محتاج 8 أسابيع. ماتقدرش تستعجل الطبيعة."`,
  },
  image: "/photos/web/calf-raise-step.webp",
  imageAlt: {
    en: "Close-up of an athlete's lower legs in a gym: she rises onto the balls of her feet on the edge of a raised platform, calf muscles clearly working.",
    ar: "لقطة قريبة لرجلين لاعبة في الجيم: طالعة على مشط رجليها على حرف منصة، وعضلات السمانة شغالة بوضوح.",
  },
  imageCredit: pexels("Amar Preciado"),
  imageCreditUrl: "https://www.pexels.com/photo/calves-of-woman-at-gym-13965339/",
  link: "",
  author: "Kamal El-Azab",
  date: "2026-06-08",
  exam: exam({
    passMark: 70,
    maxAttempts: 0,
    questions: [
      {
        id: "order",
        type: "ordering",
        text: { en: "Put the three phases of the tendon protocol in order.", ar: "رتّب المراحل التلاتة لبروتوكول الوتر." },
        points: 2,
        seconds: 45,
        options: [opt("iso", "Isometric", "ثبات"), opt("ecc", "Slow eccentric", "إطالة بطيئة"), opt("rea", "Reactive", "ارتدادي")],
      },
      {
        id: "weeks",
        type: "single",
        text: { en: "How long does real tendon remodelling take at minimum?", ar: "إعادة بناء الوتر الحقيقية بتاخد قد إيه على الأقل؟" },
        points: 1,
        seconds: 30,
        options: [opt("a", "2 to 3 weeks", "2 لـ 3 أسابيع"), opt("b", "8 to 12 weeks", "8 لـ 12 أسبوع"), opt("c", "6 months", "6 شهور")],
        correct: ["b"],
      },
      {
        id: "tempo",
        type: "numeric",
        text: { en: "In phase 2, how many seconds should the lowering take?", ar: "في المرحلة 2، النزول ياخد كام ثانية؟" },
        points: 1,
        seconds: 30,
        answer: 3,
        tolerance: 0,
      },
      {
        id: "return",
        type: "single",
        text: { en: "About how much stored energy does a healthy tendon return?", ar: "الوتر السليم بيرجّع حوالي قد إيه من الطاقة المخزنة؟" },
        points: 1,
        seconds: 30,
        options: [opt("a", "About 50%", "حوالي 50%"), opt("b", "About 90 to 93%", "حوالي 90 لـ 93%"), opt("c", "100%", "100%")],
        correct: ["b"],
      },
      {
        id: "rule",
        type: "truefalse",
        text: { en: "You can start reactive work while the slow eccentric phase still hurts.", ar: "ممكن تبدأ الشغل الارتدادي والمرحلة البطيئة لسه فيها ألم." },
        points: 1,
        seconds: 20,
        correct: tf(false),
      },
      {
        id: "stiff",
        type: "single",
        text: { en: "A stiffer tendon:", ar: "الوتر الأصلب:" },
        points: 1,
        seconds: 30,
        options: [opt("a", "Stores and returns energy faster, wasting less as heat", "بيخزن ويرجّع الطاقة أسرع ويضيّع أقل كحرارة"), opt("b", "Stretches more under the same load", "بيتمد أكتر تحت نفس الحمل"), opt("c", "Makes the muscle weaker", "بيضعّف العضلة")],
        correct: ["a"],
      },
    ],
  }),
};

export const peakArticles: ArticleSeed[] = [apt, tendon, recovery, session, power, reaction, speed, ssc];
