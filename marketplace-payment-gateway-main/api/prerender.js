/**
 * Dynamic Serverless Pre-rendering & Bot Snapshot Handler
 * Enalah Management Platform - Vercel Serverless Function
 *
 * Provides semantic HTML + JSON-LD + meta for crawlers.
 * Must stay aligned with React SEO rules in src/data/seoConfig.js
 * (Service-only schema, no fake ratings/prices, accurate titles).
 */

const USE_SUPABASE = !!(
  process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
);

let db;
if (!USE_SUPABASE) {
  try {
    const fs = require("../firestore");
    db = fs.db;
  } catch (e) {
    // Firestore not initialized
  }
}

const SITE_BASE_URL = "https://enalink.sa";
const DEFAULT_OG_IMAGE = `${SITE_BASE_URL}/og-image.jpg`;

const HOME_SEO = {
  title: "إنالة | خدمات إدارية ومهنية بضمان في السعودية",
  description:
    "منصة إنالة للخدمات الإدارية والمهنية في السعودية. وظّف مستقلين للشركات والجمعيات بضمان مالي، فواتير ضريبية، ودفع آجل للمنظمات.",
  h1: "منصة الخدمات الإدارية والمهنية",
  h1Support: "أنجز أعمالك الإدارية والمهنية مع مستقلين موثوقين بضمان مالي كامل",
};

/** Mirrors categorySeoData titles/H1/descriptions used by the React app. */
const CATEGORY_SEO = {
  "all-services": {
    title: "جميع الخدمات على إنالة | تصفح الخدمات الإدارية والمهنية",
    h1: "جميع الخدمات",
    description:
      "سوق الخدمات الإدارية والمهنية على منصة إنالة: تصفح مئات الخدمات الموجهة للشركات والجمعيات في السعودية مع ضمان مالي كامل للمشتري.",
    faqs: [
      {
        question: "كيف أختار الخدمة المناسبة لاحتياجي الإداري؟",
        answer:
          "يمكنك تصفح التصنيفات المخصصة بحسب مجال عملك، والاطلاع على تفاصيل الخدمة ونماذج أعمال البائع وتقييمات العملاء السابقة قبل بدء الطلب.",
      },
      {
        question: "ماذا أفعل إذا لم أجد الخدمة التي أبحث عنها بدقة؟",
        answer:
          "يمكنك الانتقال فوراً إلى قسم «الطلبات غير الموجودة» وطرح تفاصيل مشروعك أو طلبك ليتلقى عروضاً مباشرة وتنافسية من المتخصصين المسجلين في إنالة.",
      },
      {
        question: "كيف تضمن منصة إنالة حقوق المشتري والبائع المالية؟",
        answer:
          "تحتفظ المنصة بمبلغ الخدمة في حساب وسيط آمن (Escrow)، ولا يُحوّل المبلغ إلى رصيد مقدم الخدمة إلا بعد استلامك للمخرجات كاملة وموافقتك عليها.",
      },
    ],
  },
  "admin-services": {
    title: "خدمات إدارية وتنظيمية للشركات | إنالة",
    h1: "خدمات إدارية وتنظيمية",
    description:
      "الخدمات الإدارية والتنظيمية على منصة إنالة هي حلول إسناد مكتبي متكاملة تتيح للمنشآت والمؤسسات في السعودية إنجاز مهام السكرتارية التنفيذية، إدخال البيانات، أرشفة الملفات الرقمية، والمتابعة الإدارية اليومية عن بعد.",
    faqs: [
      {
        question: "ما الفرق بين الإسناد الإداري وتوظيف موظف؟",
        answer:
          "الإسناد الإداري يتيح لك شراء مخرجات محددة (مثل تنظيم ملفات أو إدخال بيانات) دون التزام توظيف كامل، مع مرونة في المدة والتكلفة عبر منصة إنالة.",
      },
      {
        question: "هل تناسب الخدمات الإدارية الشركات الصغيرة؟",
        answer:
          "نعم. كثير من المنشآت تبدأ بإسناد مهام متكررة (سكرتارية، تنظيم، متابعة) لتوفير الوقت قبل التوسع في التوظيف.",
      },
      {
        question: "كيف أضمن جودة العمل الإداري؟",
        answer:
          "راجع نماذج الأعمال والتقييمات، واتفق على نطاق التسليم داخل الخدمة. لا يُحرَّر مبلغ البائع إلا بعد اعتمادك للمخرجات.",
      },
    ],
  },
  "hr-services": {
    title: "خدمات موارد بشرية وشؤون موظفين للشركات | إنالة",
    h1: "خدمات الموارد البشرية وشؤون الموظفين",
    description:
      "خدمات موارد بشرية وشؤون موظفين للشركات في السعودية: هيكلة، توظيف، سياسات، واستشارات HR عبر مستقلين موثوقين على إنالة.",
    faqs: [
      {
        question: "هل تشمل خدمات HR التوظيف الكامل؟",
        answer:
          "يختلف ذلك حسب وصف كل خدمة. راجع نطاق الخدمة (فرز مرشحين، مقابلات، أو استشارة فقط) قبل الشراء، أو انشر طلباً مخصصاً إن لم تجد ما يناسبك.",
      },
      {
        question: "هل يمكن طلب سياسات موارد بشرية لمنشأتي؟",
        answer:
          "نعم عبر خدمات متخصصة في السياسات والإجراءات. تأكد أن المخرجات مناسبة لحجم منشأتك واطلب مراجعة نظامية عند اللزوم.",
      },
      {
        question: "ما علاقة خدمات HR بالخدمات القانونية؟",
        answer:
          "صياغة عقود العمل والمراجعات النظامية غالباً ضمن الحوكمة والخدمات القانونية. يمكن الربط بين التصنيفين حسب احتياجك.",
      },
    ],
  },
  "finance-accounting": {
    title: "خدمات المحاسبة والمالية للشركات | إنالة",
    h1: "خدمات المحاسبة والمالية للشركات",
    description:
      "خدمات المحاسبة والمالية على إنالة توفر للشركات ورواد الأعمال والجمعيات دعماً استشارياً وتنفيذياً يشمل دراسات الجدوى الاقتصادية، التحليل المالي، إعداد الميزانيات التقديرية، وتجهيز بيانات إقرارات الزكاة وضريبة القيمة المضافة لهيئة الزكاة والضريبة والجمارك (ZATCA).",
    faqs: [
      {
        question: "هل تشمل الخدمات مراجعة نظامية معتمدة؟",
        answer:
          "يختلف ذلك حسب وصف الخدمة ومؤهلات البائع. اقرأ نطاق العمل جيداً، واطلب توضيح الترخيص إن كنت تحتاج تقريراً نظامياً رسمياً.",
      },
      {
        question: "هل أجد مساعدة في الزكاة وضريبة القيمة المضافة؟",
        answer:
          "نعم ضمن خدمات مالية متخصصة. تحقق من تفاصيل المخرجات (نماذج، تقارير، تجهيز بيانات) قبل الشراء.",
      },
      {
        question: "متى أطلب دراسة جدوى؟",
        answer:
          "عند إطلاق مشروع أو منتج جديد أو طلب تمويل. اختر خدمة توضح المنهجية والمدة والمخرجات النهائية بوضوح.",
      },
    ],
  },
  "legal-governance": {
    title: "استشارات قانونية وصياغة عقود وحوكمة للشركات | إنالة",
    h1: "الاستشارات القانونية والحوكمة للشركات",
    description:
      "خدمات الحوكمة والصياغة القانونية على إنالة تركز على إعداد ومراجعة المستندات التعاقدية والتنظيمية للشركات في المملكة العربية السعودية، مثل صياغة العقود التجارية، اتفاقيات عدم الإفصاح (NDA)، لوائح العمل، وأطر الحوكمة.",
    faqs: [
      {
        question: "هل تغني الخدمة عن محامٍ مرخص؟",
        answer:
          "لا في كل الحالات. المنصة تسهّل الوصول لمتخصصين لصياغة ومراجعة مستندات حسب وصف الخدمة، دون أن تكون بديلاً عن التمثيل النظامي الكامل عند اللزوم.",
      },
      {
        question: "ما أنواع العقود المتوفرة عادة؟",
        answer:
          "عقود عمل، عقود تجارية، واتفاقيات خدمات — حسب ما ينشره البائعون. اقرأ نطاق الصياغة وعدد المراجعات المشمولة.",
      },
      {
        question: "هل يمكن طلب لائحة داخلية للشركة؟",
        answer:
          "نعم ضمن خدمات الحوكمة. وضّح حجم المنشأة والقطاع لتحصل على عرض أدق عبر الخدمة أو طلب مخصص.",
      },
    ],
  },
  "marketing-media": {
    title: "خدمات التسويق والإعلام الرقمي للمنشآت | إنالة",
    h1: "التسويق والإعلام الرقمي",
    description:
      "خدمات التسويق والإعلام على إنالة تمكّن الشركات والمتاجر والمنظمات غير الربحية في السعودية من بناء حضور رقمي مؤثر وجذب العملاء عبر إدارة منصات التواصل، كتابة المحتوى المتخصص، وتصميم الحملات الإعلانية.",
    faqs: [
      {
        question: "هل تناسب الخدمات الجمعيات والشركات؟",
        answer:
          "نعم. اختر بائعاً يفهم طبيعة قطاعك وأهدافه التسويقية، واطلب نماذج لأعمال سابقة مماثلة.",
      },
      {
        question: "ماذا أحدد قبل شراء خدمة سوشيال ميديا؟",
        answer:
          "حدد المنصات المستهدفة، معدل النشر الشهري، نوعية التصاميم، ونبرة المحتوى لتفادي سوء الفهم وضمان أفضل نتيجة.",
      },
      {
        question: "ما الفارق بين تسويق الشركات وتسويق الجمعيات الأهلية؟",
        answer:
          "تسويق الشركات يركز على المبيعات واكتساب العملاء، بينما تسويق الجمعيات يركز على كسب ثقة المانحين وإبراز الأثر الاجتماعي للمشاريع.",
      },
    ],
  },
  "tech-info": {
    title: "حلول تقنية وتطوير للأنظمة الإدارية | إنالة",
    h1: "تطوير المواقع والأنظمة الإدارية",
    description:
      "خدمات التكنولوجيا والمعلومات على إنالة تكرّس الحلول البرمجية والتقنية لتطوير البنية التشغيلية للمنشآت، مثل برمجة لوحات التحكم الإدارية، تطوير المواقع والمتاجر، أتمتة تدفقات العمل، والدعم الفني السحابي.",
    faqs: [
      {
        question: "هل أجد تطوير نظام إداري بسيط؟",
        answer:
          "نعم عبر خدمات مخصصة. حدّد المتطلبات والتقارير المطلوبة قبل الشراء أو انشر طلباً في الخدمات غير الموجودة.",
      },
      {
        question: "ما الفرق عن الخدمات الإلكترونية؟",
        answer:
          "الخدمات الإلكترونية تركّز غالباً على المعاملات والمنصات الرسمية، بينما التقنية هنا تشمل التطوير والبرمجة والدعم.",
      },
      {
        question: "كيف يتم تسليم الأعمال البرمجية وضمانها؟",
        answer:
          "يتم تسليم الأكواد أو تشغيل النظام على بيئة العمل المتفق عليها، مع فترة اختبار وتدقيق للمخرجات قبل اعتماد إنهاء الطلب.",
      },
    ],
  },
  "training-capacity": {
    title: "تدريب وبناء قدرات للكوادر الإدارية | إنالة",
    h1: "التدريب وبناء القدرات المؤسسية",
    description:
      "خدمات التدريب وبناء القدرات على إنالة تُعنى بتنمية المهارات الإدارية والقيادية والتنفيذية لفرق العمل والكوادر الوطنية في الشركات والجمعيات الأهلية في المملكة عبر حقائب تدريبية وورش عمل متخصصة.",
    faqs: [
      {
        question: "هل التدريب عن بعد أم حضوري؟",
        answer:
          "يحدد البائع ذلك في وصف الخدمة. تحقق من أسلوب التنفيذ قبل الشراء.",
      },
      {
        question: "من الفئات المستفيدة من خدمات التدريب؟",
        answer:
          "الكوادر الإدارية في المنشآت، موظفو الجمعيات الأهلية، والفرق التشغيلية الراغبة في تعزيز كفاءتها العملية في السوق السعودي.",
      },
      {
        question: "ما المخرجات التي يتسلمها العميل عند طلب حقيبة تدريبية؟",
        answer:
          "تشمل الحقيبة التدريبية عادة دليل المدرب، دليل المتدرب، العرض التقديمي (PowerPoint)، والأنشطة التطبيقية بحسب نطاق الخدمة.",
      },
    ],
  },
  "logistics-support": {
    title: "خدمات الدعم اللوجستي وسلاسل الإمداد للشركات | إنالة",
    h1: "خدمات الدعم اللوجستي للشركات",
    description:
      "خدمات الدعم اللوجستي على منصة إنالة توفر حلولاً مساندة في إدارة العمليات وسلاسل الإمداد، وتنسيق خدمات التخزين والشحن الداخلي والدولي للشركات والمتاجر في السعودية.",
    faqs: [
      {
        question: "ما طبيعة خدمات الدعم اللوجستي المتوفرة على إنالة؟",
        answer:
          "تشمل التنسيق مع شركات الشحن، التخطيط لعمليات التخزين والتوزيع، تتبع الشحنات، وتحسين تدفقات سلاسل الإمداد للأنشطة التجارية.",
      },
      {
        question: "من يحتاج إلى هذه الخدمات اللوجستية؟",
        answer:
          "أصحاب المتاجر الإلكترونية، المؤسسات التجارية، والمشاريع الناشئة التي تحتاج لإدارة عمليات الشحن والإمداد دون تأسيس إدارة لوجستية كاملة.",
      },
      {
        question: "كيف يتم تحديد نطاق التغطية الجغرافية للخدمة؟",
        answer:
          "يوضح كل مقدم خدمة في وصفه المدن والمناطق التي يغطيها في المملكة ونوع المتابعة المقدمة قبل الشراء.",
      },
    ],
  },
  "financial-sustainability": {
    title: "تنمية الموارد المالية والاستدامة للجمعيات | إنالة",
    h1: "تنمية الموارد المالية والاستدامة للجمعيات",
    description:
      "خدمات الاستدامة وتنمية الموارد على إنالة مخصصة لدعم القطاع غير الربحي والجمعيات والمؤسسات الأهلية في المملكة العربية السعودية لصياغة مقترحات المشاريع التنموية وبناء استراتيجيات الاستدامة المالية.",
    faqs: [
      {
        question: "هل الخدمات مخصصة للجمعيات فقط؟",
        answer:
          "التركيز على القطاع غير الربحي، وقد تفيد أيضاً المبادرات والمؤسسات الاجتماعية. راجع وصف كل خدمة.",
      },
      {
        question: "ماذا يشمل كتابة مقترح مشروع؟",
        answer:
          "عادةً هيكل المقترح، الأهداف، الميزانية المبدئية، ومخرجات متفق عليها — حسب تفاصيل البائع.",
      },
      {
        question: "هل تتوفر خيارات دفع آجل لمنظمات القطاع غير الربحي؟",
        answer:
          "نعم، تتيح منصة إنالة خيارات تعامل مرنة ودفع آجل للجمعيات والمنظمات المعتمدة وفق الشروط والضوابط المنظمة.",
      },
    ],
  },
  "e-services": {
    title: "خدمات إلكترونية ومعاملات للمنشآت | إنالة",
    h1: "الخدمات الإلكترونية للمنشآت",
    description:
      "الخدمات الإلكترونية على إنالة تقدم دعماً تنفيذياً للمنشآت والشركات في المملكة العربية السعودية لإنجاز ومتابعة المعاملات عبر المنصات الحكومية الرسمية (مثل قوى، أبشر أعمال، مقيم، ومدد).",
    faqs: [
      {
        question: "هل تنجزون معاملات منصة قوى؟",
        answer:
          "عند توفر خدمة تنص على ذلك صراحة في وصف البائع. تأكد من المتطلبات والبيانات التي يجب توفيرها من طرفك.",
      },
      {
        question: "هل الخدمة بديل عن مفوض المنشأة؟",
        answer:
          "حسب الصلاحيات التي تمنحها أنت. البائع ينفّذ ضمن ما تسمح به أنظمتك ووصف الخدمة المتفق عليه.",
      },
      {
        question: "ما علاقتها بخدمات الموارد البشرية؟",
        answer:
          "معاملات الموظفين والمنشآت غالباً تتقاطع مع HR. يمكنك التنقل بين التصنيفين حسب المهمة.",
      },
    ],
  },
  "project-management": {
    title: "إدارة المشاريع والإسناد الحكومي للشركات | إنالة",
    h1: "إدارة المشاريع والإسناد",
    description:
      "خدمات إدارة المشاريع والإسناد على إنالة مصممة لتلبية متطلبات الشركات والجهات التي تنفذ مشاريع إدارية ومبادرات تنموية في السعودية، بمتابعة مؤشرات الإنجاز الدورية (KPIs) وإعداد كراسات الشروط.",
    faqs: [
      {
        question: "هل تشمل الخدمات إعداد كراسة شروط؟",
        answer:
          "عند توفرها في وصف الخدمة. وضّح نوع المشروع والجهة المستفيدة قبل الشراء.",
      },
      {
        question: "هل يناسب التصنيف الجمعيات والمبادرات؟",
        answer:
          "نعم لكثير من مشاريع المتابعة والتقارير. راجع أمثلة أعمال البائع.",
      },
      {
        question: "كيف يتم توثيق مخرجات إدارة المشروع؟",
        answer:
          "يُرفق مقدم الخدمة تقارير دورية ومستندات الإنجاز المتفق عليها داخل المنصة لاعتمادها قبل إتمام الطلب.",
      },
    ],
  },
  Other: {
    title: "خدمات متنوعة وحلول مخصصة | إنالة",
    h1: "خدمات أخرى",
    description:
      "خدمات مهنية متنوعة وحلول مخصصة للمنشآت خارج التصنيفات الرئيسية على إنالة، مع إمكانية طرح طلبك في قسم الخدمات غير الموجودة.",
    faqs: [
      {
        question: "ما نوعية الخدمات المعروضة في هذا القسم؟",
        answer:
          "يحتوي على خدمات مهنية مبتكرة أو مخصصة لا تندرج حصراً تحت تصنيف واحد، مع التزام تام بضوابط المنصة وجودة التسليم.",
      },
      {
        question: "كيف أحصل على خدمة مخصصة غير معروضة؟",
        answer:
          "توجه إلى صفحة «اطلب خدمة غير موجودة»، واكتب تفاصيل احتياجك وميزانيتك لتستقبل عروضاً مباشرة من المتخصصين.",
      },
    ],
  },
};

/** Arabic mainCategory titles → route ids (matches serviceData.categories). */
const CATEGORY_TITLE_TO_ID = {
  "جميع الخدمات": "all-services",
  "الخدمات الإدارية والتنظيمية": "admin-services",
  "الموارد البشرية / شؤون الموظفين": "hr-services",
  "المالية والمحاسبة": "finance-accounting",
  "الحوكمة والخدمات القانونية": "legal-governance",
  "التسويق والإعلام": "marketing-media",
  "التكنولوجيا والمعلومات": "tech-info",
  "التدريب وبناء القدرات": "training-capacity",
  "خدمات الدعم اللوجستي": "logistics-support",
  "تنمية الموارد المالية والاستدامة": "financial-sustainability",
  "الخدمات الإلكترونية": "e-services",
  "إدارة المشاريع والإسناد الحكومي": "project-management",
  "خدمات أخرى": "Other",
};

const HOME_FAQS = [
  {
    question: "كيف يضمن المشتري استلام الخدمة بالجودة المطلوبة؟",
    answer:
      "لا يستلم البائع أي مبلغ إلا بعد مراجعتك واعتمادك التام للمخرجات، مع إمكانية طلب التعديلات أو استرجاع المبلغ فوراً.",
  },
  {
    question: "ما هي طرق الدفع المتاحة وهل يتوفر دفع آجل؟",
    answer:
      "نوفر الدفع الفوري عبر مدى، فيزا، ماستركارد، و Apple Pay عبر PayTabs، كما نتيح خيار الدفع الآجل للمنظمات والجمعيات.",
  },
  {
    question: "كيف يمكنني الانضمام وتقديم خدماتي كبائع محترف؟",
    answer:
      "يمكنك إنشاء حساب بائع مجاناً وتوثيق هويتك وخبراتك، ونشر خدماتك مباشرة مع عمولة منخفضة تبلغ 10% فقط.",
  },
  {
    question: "هل يتم إصدار فواتير ضريبية نظامية؟",
    answer:
      "نعم، جميع المعاملات تصدر بها فواتير إلكترونية معتمدة قابلة للتحميل والتوثيق المالي.",
  },
  {
    question: "كيف ومتى يمكن لمقدم الخدمة سحب أرباحه؟",
    answer:
      "يمكنك سحب أرباحك مباشرة إلى حسابك البنكي في أي بنك سعودي بمجرد تحول الرصيد إلى متاح، وتتم معالجة التحويلات البنكية خلال 24 إلى 48 ساعة عمل.",
  },
  {
    question: "هل تقدم المنصة خدماتها للشركات والجهات غير الربحية؟",
    answer:
      "نعم، توفر المنصة حلولاً مؤسسية متكاملة تشمل الفواتير الضريبية المعتمدة، اتفاقيات الدفع الآجل، وحفظ حقوق الملكية الفكرية وسرية البيانات.",
  },
];

const BLOG_ARTICLES_DATA = {
  "buy-administrative-services-guarantee-guide": {
    slug: "buy-administrative-services-guarantee-guide",
    title: "كيف تشتري خدمة إدارية بضمان مالي كامل في السعودية؟",
    seoTitle: "كيف تشتري خدمة إدارية بضمان مالي كامل؟ | مدونة إنالة",
    description: "دليل خطوة بخطوة لشراء الخدمات الإدارية والمهنية بضمان مالي، وكيف يحمي نظام الحساب الوسيط (Escrow) مدفوعاتك حتى استلام المخرجات.",
    summary: "شراء خدمة إدارية بضمان مالي في السعودية يتم عبر إيداع قيمة الخدمة في حساب وسيط آمن (Escrow) تابع للمنصة، حيث يُحجز المبلغ بالكامل ولا يُحوّل إلى مقدم الخدمة إلا بعد استلامك للمخرجات ومطابقتها للمواصفات المتفق عليها.",
    pillarId: "admin-services",
    pillarName: "الخدمات الإدارية والتنظيمية",
    publishedAt: "2026-09-20",
    faqs: [
      { question: "هل يمكنني استرجاع أموالي إذا ألغيت الطلب؟", answer: "نعم، يُسترد كامل المبلغ لمحفظتك أو بطاقتك إذا لم يلتزم البائع بالبدء ضمن المدة المحددة." },
      { question: "كيف أحصل على فاتورة ضريبية للمنشأة؟", answer: "تصدر الفاتورة الإلكترونية المعتمدة فور اكتمال الطلب متضمنة الأرقام الضريبية الرسمية." },
    ],
  },
  "seller-guide-publish-successful-service": {
    slug: "seller-guide-publish-successful-service",
    title: "دليل البائع: كيف تنشر خدمة تجذب المشترين وتحقق طلبات في السعودية؟",
    seoTitle: "دليل البائع: كيف تنشر خدمة تجذب المشترين في السعودية؟ | إنالة",
    description: "دليل البائع المتكامل لنشر خدمات مهنية وإدارية ناجحة، صياغة المخرجات بدقة، وتحديد الأسعار المناسبة لسوق المنشآت والشركات السعودية.",
    summary: "لتحقيق مبيعات مستمرة كبائع مستقل في السوق السعودي، ركز على حل مشكلة إدارية محددة للمنشأة، وحدد مخرجات رقمية قابلة للقياس، وضع تسعيراً واقعياً يعكس القيمة التنافسية.",
    pillarId: "admin-services",
    pillarName: "دليل البائعين والمستقلين",
    publishedAt: "2026-09-21",
    faqs: [
      { question: "كم يستغرق قبول الخدمة الجديدة بعد إرسالها؟", answer: "تتم مراجعة الخدمات من فريق الجودة خلال 24 ساعة للتحقق من وضوح المخرجات." },
      { question: "كيف أسحب أرباحي بعد تسليم الطلبات؟", answer: "تتاح الأرباح في رصيدك القابل للسحب بعد انتهاء فترة الأمان ويمكن تحويلها لحسابك البنكي السعودي." },
    ],
  },
  "administrative-outsourcing-vs-hiring-guide": {
    slug: "administrative-outsourcing-vs-hiring-guide",
    title: "الفرق بين الإسناد الإداري وتوظيف موظف: متى تختار كل خيار لمنشأتك؟",
    seoTitle: "الفرق بين الإسناد الإداري والتوظيف للشركات | مدونة إنالة",
    description: "مقارنة تشغيلية ومالية بين توظيف موظف إداري ثابت والاعتماد على الإسناد الإداري المستقل في السعودية: التكلفة، المرونة، وحجم العمل.",
    summary: "الفرق الأساسي هو أن التوظيف يتطلب التزاماً تعاقدياً وتكاليف شهرية ثابتة بغض النظر عن حجم العمل، بينما الإسناد الإداري يتيح للمنشأة دفع تكلفة المخرجات الفعلية فقط وبمرونة تشغيلية عالية.",
    pillarId: "admin-services",
    pillarName: "الخدمات الإدارية والتنظيمية",
    publishedAt: "2026-09-21",
    faqs: [
      { question: "هل يمكن التعاقد مع مقدم خدمة إدارية لمهام دورية؟", answer: "نعم، يمكنك تجديد الطلبات شهرياً أو الاتفاق على حزمة مهام دورية تسلم على دفعات منتظمة." },
      { question: "كيف أضمن سرية بيانات شركتي عند الاستعانة بمستقل؟", answer: "يمكنك توقيع اتفاقية عدم إفصاح (NDA) مع مقدم الخدمة، كما توفر المنصة سجلاً موثقاً للمراسلات." },
    ],
  },
  "feasibility-study-guide-saudi-startups": {
    slug: "feasibility-study-guide-saudi-startups",
    title: "دراسة الجدوى الاقتصادية: متى تحتاجها شركتك ومن يعدها باحترافية؟",
    seoTitle: "دراسة الجدوى الاقتصادية: متى تحتاجها ومن يعدها؟ | إنالة",
    description: "دليل شامل لأصحاب الأعمال والمستثمرين في السعودية حول إعداد دراسات الجدوى المعتمدة: عناصرها، متطلبات جهات التمويل، ومعايير اختيار المستشار المالي.",
    summary: "تحتاج منشأتك إلى دراسة جدوى اقتصادية قبل إطلاق مشروع جديد، أو للتوسع في خطوط إنتاجية وفروع جديدة، أو لتقديمها لجهات التمويل الرسمية مثل بنك التنمية الاجتماعية أو الصناديق التنموية.",
    pillarId: "finance-accounting",
    pillarName: "المالية والمحاسبة",
    publishedAt: "2026-09-21",
    faqs: [
      { question: "ما الفرق بين دراسة الجدوى والتحليل المالي؟", answer: "دراسة الجدوى تتنبأ بمستقبل مشروع لم يبدأ بعد، بينما التحليل المالي يقيس أداء وبيانات منشأة قائمة بالفعل." },
      { question: "كم تستغرق صياغة دراسة جدوى احترافية؟", answer: "تستغرق عادة بين 5 إلى 14 يوم عمل حسب حجم المشروع وتوفر البيانات السوقية والفنية." },
    ],
  },
  "essential-government-e-services-saudi-enterprises": {
    slug: "essential-government-e-services-saudi-enterprises",
    title: "المعاملات الإلكترونية التي تحتاجها كل منشأة سعودية: دليل شامل للمنصات الحكومية",
    seoTitle: "دليل المعاملات الإلكترونية للمنشآت والشركات في السعودية | إنالة",
    description: "دليل شامل لأصحاب المنشآت في السعودية حول أبرز المنصات الحكومية الإلكترونية: قوى، مقيم، الزكاة والضريبة، سبل، ومدد، وكيفية إدارتها بفاعلية.",
    summary: "تعتمد إدارة المنشآت في السعودية على شبكة منصات حكومية إلكترونية متكاملة تشمل منصة قوى، نظام مدد، منصة الزكاة والضريبة والجمارك، ومنصة مقيم؛ وتفويض مختصين بإدارتها يضمن الالتزام وتفادي الغرامات.",
    pillarId: "e-services",
    pillarName: "الخدمات الإلكترونية",
    publishedAt: "2026-09-21",
    faqs: [
      { question: "هل يمكن إنجاز نقل كفالة إلكترونياً بالكامل؟", answer: "نعم، تتم كافة إجراءات نقل الخدمات إلكترونياً عبر منصتي قوى ومقيم دون مراجعة مكاتب العمل." },
      { question: "ماذا يعني وجود ملاحظة في نظام حماية الأجور مدد؟", answer: "يعني وجود عدم تطابق بين الرواتب المسجلة بالعقود والرواتب المحولة بنكياً ويتطلب تبريراً نظامياً." },
    ],
  },
  "build-startup-organizational-structure-guide": {
    slug: "build-startup-organizational-structure-guide",
    title: "كيف تبني هيكلاً تنظيمياً فعالاً لشركتك الناشئة في السعودية؟",
    seoTitle: "بناء الهيكل التنظيمي للشركات الناشئة في السعودية | إنالة",
    description: "دليل عملي لمؤسسي الشركات في السعودية لتصميم هيكل تنظيمي مرن يحدد المسؤوليات ويدعم التوسع دون تضخم وظيفي أو تداخل في الصلاحيات.",
    summary: "بناء هيكل تنظيمي لشركة ناشئة يبدأ بتحديد الوظائف والعمليات الجوهرية (المنتج، العمليات، المبيعات، والإدارة المالية) بدلاً من المسميات الفضفاضة، مع وضع خطوط مسؤولية واضحة تمنع تداخل الصلاحيات.",
    pillarId: "hr-services",
    pillarName: "الموارد البشرية وشؤون الموظفين",
    publishedAt: "2026-09-21",
    faqs: [
      { question: "متى يجب مراجعة وتحديث الهيكل التنظيمي؟", answer: "يُنصح بمراجعته كل 6 إلى 12 شهراً أو عند التوسع بإضافة منتج أو خطة توظيف جديدة." },
      { question: "هل توجد متطلبات لهيكل تنظيمي بنظام العمل السعودي؟", answer: "تطلب وزارة الموارد البشرية وجود لائحة تنظيم عمل معتمدة تتضمن الهيكل وتوزيع الصلاحيات." },
    ],
  },
  "essential-commercial-contracts-saudi-companies": {
    slug: "essential-commercial-contracts-saudi-companies",
    title: "أنواع العقود التي تحتاجها كل شركة سعودية: نظرة عملية لحماية أعمالك",
    seoTitle: "أنواع العقود التجارية للشركات في السعودية | مدونة إنالة",
    description: "دليل قانوني وعملي يستعرض أهم العقود التجارية التي تحمي المنشآت والشركات في السعودية: عقود العمل، اتفاقيات تقديم الخدمات، وعقود عدم الإفصاح (NDA).",
    summary: "تحتاج الشركات في السعودية إلى أربعة عقود تجارية أساسية: اتفاقية تأسيس الشركاء، عقود العمل الموثقة بنظام قوى، اتفاقيات تقديم الخدمات وتوريدها، واتفاقيات عدم الإفصاح والسرية (NDA).",
    pillarId: "legal-governance",
    pillarName: "الحوكمة والخدمات القانونية",
    publishedAt: "2026-09-21",
    faqs: [
      { question: "هل العقود الموقعة إلكترونياً معترف بها أمام القضاء السعودي؟", answer: "نعم، وفقاً لنظام التعاملات الإلكترونية السعودي، تتمتع التوقيعات والعقود الإلكترونية بالحجية القانونية الكاملة." },
      { question: "ماذا يعني بند القوة القاهرة في العقود التجارية؟", answer: "هو بند يعفي الأطراف مؤقتاً من التزاماتهم في حال وقوع أحداث استثنائية خارجة عن الإرادة كالكوارث الطبيعية." },
    ],
  },
  "qiwa-platform-guide-saudi-enterprises": {
    slug: "qiwa-platform-guide-saudi-enterprises",
    title: "منصة قوى للمنشآت: أبرز الخدمات والمتطلبات لإدارة أعمالك نظامياً",
    seoTitle: "دليل منصة قوى للمنشآت والشركات في السعودية | مدونة إنالة",
    description: "شرح شامل لأبرز خدمات منصة قوى للمنشآت السعودية: توثيق العقود، لوائح تنظيم العمل، نقل الخدمات، وإدارة نسب التوطين لتفادي إيقاف الخدمات.",
    summary: "منصة قوى هي المنصة الرقمية الموحدة لوزارة الموارد البشرية والتنمية الاجتماعية في السعودية، والمنفذ الوحيد لتوثيق عقود الموظفين، احتساب نسب التوطين (نطاقات)، وإصدار التأشيرات ونقل الخدمات.",
    pillarId: "e-services",
    pillarName: "الخدمات الإلكترونية",
    publishedAt: "2026-09-22",
    faqs: [
      { question: "هل تؤثر منصة قوى على المنشآت التي لا تملك عمالة وافدة؟", answer: "نعم، قوى إلزامية لجميع المنشآت بما فيها التي توظف مواطنين سعوديين فقط لتوثيق عقودهم واعتماد اللوائح." },
      { question: "ما هي رسوم الاشتراك السنوي في منصة قوى؟", answer: "تحدد رسوم المنصة بناء على عدد العمالة الكلي بالمنشأة ويتم سدادها عبر نظام سداد الحكومي." },
    ],
  },
  "tender-specifications-rfp-preparation-guide": {
    slug: "tender-specifications-rfp-preparation-guide",
    title: "كيف تعد كراسة شروط ومواصفات لمناقصة باحترافية؟ دليل عملي للمشتريات",
    seoTitle: "دليل إعداد كراسة الشروط والمواصفات (RFP) للمناقصات | إنالة",
    description: "دليل شامل لإعداد كراسة الشروط والمواصفات للمشاريع والمناقصات: صياغة نطاق العمل، معايير التقييم الفني والمالي، وتجنب ثغرات التعاقد.",
    summary: "إعداد كراسة الشروط والمواصفات (RFP) الناجحة يتطلب تحديد نطاق المشروع بدقة متناهية، وصياغة متطلبات فنية غير قابلة للتأويل، ووضع معايير تقييم واضحة للعروض الفنية والمالية وجدول زمني محدد للتسليم.",
    pillarId: "project-management",
    pillarName: "إدارة المشاريع والمناقصات",
    publishedAt: "2026-09-22",
    faqs: [
      { question: "ما الفرق بين كراسة الشروط (RFP) وطلب عرض الأسعار (RFQ)؟", answer: "الـ RFQ يطلب عندما تكون المواصفات قياسية، بينما الـ RFP يطلب للمشاريع التي تتطلب حلولاً وتخطيطاً فنياً متكاملاً." },
      { question: "هل يمكن لمنشأة صغيرة إعداد كراسة شروط لمشترياتها؟", answer: "نعم، إعداد كراسة مصغرة يضمن لك الحصول على عروض منافسة واضحة ويحميك من تقلبات الأسعار." },
    ],
  },
  "write-compelling-service-title-description": {
    slug: "write-compelling-service-title-description",
    title: "كيف تكتب عنوان ووصف خدمة واضح وجذاب يحقق مبيعات مستمرة؟",
    seoTitle: "كيف تكتب عنوان ووصف خدمة احترافي يجذب المشترين؟ | إنالة",
    description: "دليل عملي للبائعين والمستقلين لصياغة عناوين وأوصاف خدمات قوية تجذب المشترين وتظهر في نتائج البحث الأولى، مع أمثلة واقعية جاهزة للتطبيق.",
    summary: "العنوان الناجح للخدمة يجمع بين الوضوح وتحديد المخرج الدقيق وتضمين الكلمة المفتاحية، بينما الوصف الفعال يجيب مباشرة عما سيحصل عليه المشتري، وحجم العمل، والشروط، والتعديلات دون حشو أو غموض.",
    pillarId: "admin-services",
    pillarName: "دليل البائعين والمستقلين",
    publishedAt: "2026-09-22",
    faqs: [
      { question: "هل يمكنني تعديل عنوان الخدمة ووصفها بعد نشرها؟", answer: "نعم، يمكنك تعديل الخدمة في أي وقت وسيتم تحديثها فوراً أو مراجعتها من فريق الجودة." },
      { question: "كم عدد الكلمات المناسب لوصف الخدمة؟", answer: "الوصف المثالي يتراوح بين 150 إلى 300 كلمة ليكون كافياً لتوضيح التفاصيل دون إطالة مملة." },
    ],
  },
};

function escapeHtml(str) {
  if (!str || typeof str !== "string") return "";
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function truncateText(raw, maxLength = 155) {
  if (!raw || typeof raw !== "string") return "";
  const cleaned = raw
    .replace(/<[^>]*>/g, " ")
    .replace(/[\r\n\t]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return "";
  if (cleaned.length <= maxLength) return cleaned;
  const sliced = cleaned.slice(0, maxLength - 1);
  const lastSpace = sliced.lastIndexOf(" ");
  return `${(lastSpace > 60 ? sliced.slice(0, lastSpace) : sliced).trim()}…`;
}

function resolvePublicImage(url) {
  if (typeof url !== "string") return null;
  const trimmed = url.trim();
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) return trimmed;
  return null;
}

function absoluteUrl(pathOrUrl) {
  if (!pathOrUrl) return `${SITE_BASE_URL}/`;
  if (pathOrUrl.startsWith("http://") || pathOrUrl.startsWith("https://")) return pathOrUrl;
  const path = pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`;
  return path === "/" ? `${SITE_BASE_URL}/` : `${SITE_BASE_URL}${path}`;
}

function resolveCategoryRoute(service) {
  if (service?.categoryId && CATEGORY_SEO[service.categoryId]) {
    const id = service.categoryId;
    return {
      id,
      path: `/category/${id}`,
      title: CATEGORY_SEO[id].h1,
    };
  }
  const title =
    (typeof service?.mainCategory === "string" && service.mainCategory.trim()) ||
    (typeof service?.category === "string" && service.category.trim()) ||
    "";
  const id = CATEGORY_TITLE_TO_ID[title];
  if (id && CATEGORY_SEO[id] && id !== "all-services") {
    return { id, path: `/category/${id}`, title: CATEGORY_SEO[id].h1 };
  }
  return { id: null, path: "/categories", title: title || "التصنيفات" };
}

function buildBreadcrumbSchema(items) {
  if (!Array.isArray(items) || items.length < 2) return null;
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.url),
    })),
  };
}

function buildFAQSchema(faqs) {
  if (!Array.isArray(faqs) || !faqs.length) return null;
  const mainEntity = faqs
    .filter((f) => f?.question && f?.answer)
    .map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: { "@type": "Answer", text: faq.answer },
    }));
  if (!mainEntity.length) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity,
  };
}

function resolveAggregateRating(service, owner) {
  const serviceCount = Number(
    service?.ratingsCount ?? service?.reviewCount ?? service?.reviewsCount ?? service?.totalReviews,
  );
  const serviceRating = Number(
    service?.rating ?? service?.averageRating ?? service?.ratingAverage,
  );
  if (
    Number.isFinite(serviceCount) &&
    serviceCount > 0 &&
    Number.isFinite(serviceRating) &&
    serviceRating >= 1 &&
    serviceRating <= 5
  ) {
    return { ratingValue: serviceRating.toFixed(1), reviewCount: Math.floor(serviceCount) };
  }

  const sellerCount = Number(owner?.sellerStats?.totalReviews);
  const sellerRating = Number(owner?.sellerStats?.averageRating);
  if (
    Number.isFinite(sellerCount) &&
    sellerCount > 0 &&
    Number.isFinite(sellerRating) &&
    sellerRating >= 1 &&
    sellerRating <= 5
  ) {
    return { ratingValue: sellerRating.toFixed(1), reviewCount: Math.floor(sellerCount) };
  }
  return null;
}

function buildServiceSchema(service, owner, serviceId, coverImg, categoryRoute) {
  const serviceUrl = absoluteUrl(`/service/${serviceId}`);
  const providerName = owner?.fullName || owner?.name || owner?.username || null;
  const schema = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: service.title,
    description: truncateText(service.description || service.title, 300) || service.title,
    url: serviceUrl,
    image: coverImg,
    provider: providerName
      ? {
          "@type": "Person",
          name: providerName,
          url: owner?.username ? absoluteUrl(`/user/${owner.username}`) : undefined,
        }
      : {
          "@type": "Organization",
          name: "Enalah",
          url: SITE_BASE_URL,
        },
    areaServed: { "@type": "Country", name: "Saudi Arabia" },
    category: service.category || service.mainCategory || categoryRoute.title,
  };

  const priceNum = Number(service.price);
  const isPublished = !service.status || service.status === "published" || service.status === "active";
  if (Number.isFinite(priceNum) && priceNum >= 0) {
    schema.offers = {
      "@type": "Offer",
      price: String(priceNum),
      priceCurrency: "SAR",
      availability: isPublished
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      url: serviceUrl,
    };
  }

  const aggregate = resolveAggregateRating(service, owner);
  if (aggregate) {
    schema.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: aggregate.ratingValue,
      bestRating: "5",
      worstRating: "1",
      reviewCount: aggregate.reviewCount,
    };
  }

  return schema;
}

/**
 * Render HTML document for crawlers.
 */
function buildHtml({
  title,
  description,
  keywords,
  canonicalUrl,
  ogImage,
  ogType = "website",
  schemas = [],
  bodyHtml = "",
  noIndex = false,
}) {
  const fullCanonical = absoluteUrl(canonicalUrl || "/");
  const validOgImage =
    ogImage && String(ogImage).startsWith("http") ? ogImage : DEFAULT_OG_IMAGE;
  const robots = noIndex
    ? "noindex, nofollow"
    : "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1";

  const safeDescription = truncateText(description || "", 300) || HOME_SEO.description;

  const scriptsHtml = schemas
    .filter(Boolean)
    .map((s) => `  <script type="application/ld+json">\n${JSON.stringify(s)}\n  </script>`)
    .join("\n");

  const canonicalBlock = noIndex
    ? ""
    : `  <link rel="canonical" href="${fullCanonical}" />
  <link rel="alternate" hrefLang="ar" href="${fullCanonical}" />
  <link rel="alternate" hrefLang="ar-SA" href="${fullCanonical}" />
  <link rel="alternate" hrefLang="x-default" href="${fullCanonical}" />`;

  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(safeDescription)}" />
  <meta name="keywords" content="${escapeHtml(keywords || "خدمات إدارية, مستقلين السعودية, منصة إنالة")}" />
  <meta name="author" content="منصة إنالة الإدارية - Enalah Platform" />
  <meta name="robots" content="${robots}" />
${canonicalBlock}

  <meta property="og:type" content="${escapeHtml(ogType)}" />
  <meta property="og:site_name" content="منصة إنالة الإدارية" />
  <meta property="og:url" content="${fullCanonical}" />
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(safeDescription)}" />
  <meta property="og:image" content="${validOgImage}" />
  <meta property="og:locale" content="ar_SA" />

  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:site" content="@Enalah_Com" />
  <meta name="twitter:creator" content="@Enalah_Com" />
  <meta name="twitter:title" content="${escapeHtml(title)}" />
  <meta name="twitter:description" content="${escapeHtml(safeDescription)}" />
  <meta name="twitter:image" content="${validOgImage}" />

${scriptsHtml}

  <style>
    body { font-family: system-ui, -apple-system, sans-serif; line-height: 1.6; color: #1e293b; background: #f8fafc; margin: 0; padding: 20px; }
    .container { max-width: 900px; margin: 0 auto; background: #fff; border-radius: 12px; padding: 32px; box-shadow: 0 4px 12px rgba(0,0,0,0.05); }
    h1 { color: #0e3359; font-size: 26px; margin-top: 0; }
    .price { font-size: 22px; font-weight: bold; color: #346888; margin: 16px 0; }
    .meta { color: #64748b; font-size: 14px; margin-bottom: 20px; }
    .desc { font-size: 16px; line-height: 1.8; color: #334155; margin-bottom: 24px; white-space: pre-line; }
    .btn { display: inline-block; background: #346888; color: #fff; text-decoration: none; padding: 12px 24px; border-radius: 8px; font-weight: bold; }
    .img-preview { max-width: 100%; height: auto; border-radius: 8px; margin-bottom: 20px; }
    .faq h3 { font-size: 16px; color: #0e3359; margin-bottom: 4px; }
  </style>
</head>
<body>
  <div class="container">
    ${bodyHtml}
  </div>
</body>
</html>`;
}

function sendHtml(res, status, html) {
  res.status(status).send(html);
}

module.exports = async function handler(req, res) {
  try {
    const rawPath = req.query.path || req.query.url || "/";
    let path = typeof rawPath === "string" ? rawPath.trim() : "/";
    if (!path.startsWith("/")) path = `/${path}`;
    if (path.length > 1 && path.endsWith("/")) path = path.slice(0, -1);

    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader(
      "Cache-Control",
      "public, max-age=1800, s-maxage=86400, stale-while-revalidate=86400",
    );
    res.setHeader("Vary", "User-Agent");

    // 1. Service Page
    const serviceMatch = path.match(/^\/service\/([a-zA-Z0-9_-]+)$/);
    if (serviceMatch) {
      const serviceId = serviceMatch[1];
      let service = null;
      let docExists = false;

      if (USE_SUPABASE) {
        const { getSupabaseAdmin } = require("../supabase");
        const supabase = getSupabaseAdmin();
        const { data: s, error: sErr } = await supabase
          .from("services")
          .select("*")
          .eq("id", serviceId)
          .maybeSingle();

        if (s) {
          docExists = true;
          service = {
            ...s,
            userId: s.user_id,
            title: s.title,
            description: s.description,
            price: s.price,
            status: s.status,
            category: s.category,
            mainCategory: s.main_category || s.category,
            categoryId: null,
            coverImageUrl: s.cover_image_url,
            deliveryTime: s.delivery_time,
            galleryImages: s.gallery_image_urls || [],
            images: s.gallery_image_urls || [],
            username: s.username,
            createdAt: s.created_at,
            updatedAt: s.updated_at,
          };
        }
      } else if (db) {
        const doc = await db.collection("services").doc(serviceId).get();
        if (doc.exists) {
          docExists = true;
          service = doc.data() || {};
        }
      }

      if (!docExists || !service) {
        return sendHtml(
          res,
          404,
          buildHtml({
            title: "الخدمة غير موجودة | منصة إنالة",
            description: "عذراً، الخدمة المطلوبة غير متوفرة أو تم حذفها.",
            canonicalUrl: `/service/${serviceId}`,
            noIndex: true,
            bodyHtml:
              "<h1>الخدمة غير موجودة</h1><p>عذراً، لم نتمكن من العثور على هذه الخدمة.</p>",
          }),
        );
      }

      const status = service.status;
      if (status && status !== "published" && status !== "active") {
        return sendHtml(
          res,
          404,
          buildHtml({
            title: "الخدمة غير متاحة | منصة إنالة",
            description: "هذه الخدمة غير متاحة حالياً على منصة إنالة.",
            canonicalUrl: `/service/${serviceId}`,
            noIndex: true,
            bodyHtml: "<h1>الخدمة غير متاحة</h1>",
          }),
        );
      }

      let owner = null;
      const ownerId = service.userId || service.user_id;
      if (ownerId) {
        if (USE_SUPABASE) {
          const { getSupabaseAdmin } = require("../supabase");
          const supabase = getSupabaseAdmin();
          const { data: o } = await supabase
            .from("profiles")
            .select("*")
            .eq("id", ownerId)
            .maybeSingle();
          if (o) {
            owner = {
              fullName: o.full_name,
              username: o.username,
              jobTitle: o.job_title,
              profileImage: o.profile_image_url,
            };
          }
        } else if (db) {
          const ownerDoc = await db.collection("users").doc(ownerId).get();
          if (ownerDoc.exists) owner = ownerDoc.data();
        }
      }

      const ownerName =
        owner?.fullName || owner?.name || owner?.username || "مستقل";
      const titleCore = truncateText(service.title || "خدمة", 55);
      const title = `${titleCore} | ${ownerName} | إنالة`;
      const description =
        truncateText(service.description, 155) ||
        `${service.title || "خدمة مهنية"} من ${ownerName} على منصة إنالة للخدمات الإدارية والمهنية في السعودية.`;

      const coverImg =
        resolvePublicImage(service.coverImageUrl) ||
        (Array.isArray(service.images)
          ? resolvePublicImage(service.images[0])
          : null) ||
        DEFAULT_OG_IMAGE;

      const categoryRoute = resolveCategoryRoute(service);
      const priceLabel = Number.isFinite(Number(service.price))
        ? `${service.price} ريال سعودي`
        : "حسب الاتفاق";

      const serviceSchema = buildServiceSchema(
        service,
        owner,
        serviceId,
        coverImg,
        categoryRoute,
      );
      const breadcrumbSchema = buildBreadcrumbSchema([
        { name: "الرئيسية", url: "/" },
        { name: "التصنيفات", url: "/categories" },
        { name: categoryRoute.title, url: categoryRoute.path },
        { name: service.title || "الخدمة", url: `/service/${serviceId}` },
      ]);

      const featuresHtml =
        Array.isArray(service.features) &&
        service.features.filter((f) => f && typeof f === "string" && f.trim()).length > 0
          ? `<h2>ماذا تشمل هذه الخدمة؟</h2><ul>${service.features
              .filter((f) => f && typeof f === "string" && f.trim())
              .map((f) => `<li>${escapeHtml(f)}</li>`)
              .join("")}</ul>`
          : "";

      const receiveHtml =
        Array.isArray(service.receive) &&
        service.receive.filter((r) => r && typeof r === "string" && r.trim()).length > 0
          ? `<h2>ما المخرجات التي سيتسلمها المشتري؟</h2><ul>${service.receive
              .filter((r) => r && typeof r === "string" && r.trim())
              .map((r) => `<li>${escapeHtml(r)}</li>`)
              .join("")}</ul>`
          : "";

      const deliveryTimeHtml = service.deliveryTime
        ? `<h2>كم يستغرق تنفيذ الخدمة؟</h2><p>مدة التسليم المحددة هي: <strong>${escapeHtml(service.deliveryTime)}</strong>. يبدأ احتساب الوقت فور تزويد البائع بالمتطلبات.</p>`
        : "";

      const guaranteeHtml = `
        <h2>كيف يتم تنفيذ الخدمة وضمان الحقوق؟</h2>
        <p>تتم كافة مراحل التواصل والاتفاق وتسليم الملفات عبر نظام المحادثات والطلبات الداخلي في منصة إنالة، مع إمكانية طلب تعديلات قبل الاعتماد وحماية كاملة للحقوق.</p>
      `;

      const bodyHtml = `
        <nav style="font-size: 13px; color: #64748b; margin-bottom: 16px;">
          <a href="${SITE_BASE_URL}/" style="color: #346888; text-decoration: none;">الرئيسية</a> &gt;
          <a href="${SITE_BASE_URL}/categories" style="color: #346888; text-decoration: none;">التصنيفات</a> &gt;
          <a href="${absoluteUrl(categoryRoute.path)}" style="color: #346888; text-decoration: none;">${escapeHtml(categoryRoute.title)}</a> &gt;
          <span>${escapeHtml(service.title || "")}</span>
        </nav>
        <h1>${escapeHtml(service.title || "خدمة")}</h1>
        <div class="meta">
          <span>بواسطة: <strong>${escapeHtml(ownerName)}</strong></span> |
          <span>التصنيف: <strong>${escapeHtml(categoryRoute.title)}</strong></span>
        </div>
        <img src="${coverImg}" alt="${escapeHtml(service.title || "خدمة")} - صورة الخدمة الرئيسية" class="img-preview" width="1200" height="630" />
        <div class="price">السعر: ${escapeHtml(priceLabel)}</div>
        <div class="desc">${escapeHtml(service.description || "")}</div>
        ${featuresHtml}
        ${receiveHtml}
        ${deliveryTimeHtml}
        ${guaranteeHtml}
        <br/>
        <a href="${absoluteUrl(`/service/${serviceId}`)}" class="btn">عرض تفاصيل الخدمة على منصة إنالة</a>
      `;

      return sendHtml(
        res,
        200,
        buildHtml({
          title,
          description,
          canonicalUrl: `/service/${serviceId}`,
          ogImage: coverImg,
          ogType: "website",
          schemas: [serviceSchema, breadcrumbSchema],
          bodyHtml,
        }),
      );
    }

    // 2. User Profile
    const userMatch = path.match(/^\/user\/([A-Za-z0-9_]+)$/);
    if (userMatch) {
      const username = userMatch[1];
      let user = null;

      if (USE_SUPABASE) {
        const { getSupabaseAdmin } = require("../supabase");
        const supabase = getSupabaseAdmin();
        const { data: p } = await supabase
          .from("profiles")
          .select("*")
          .eq("username", username)
          .maybeSingle();

        if (p) {
          user = {
            fullName: p.full_name,
            username: p.username,
            userType: p.user_type,
            jobTitle: p.job_title,
            about: p.bio || p.about,
            profileImage: p.profile_image_url,
          };
        }
      } else if (db) {
        const snap = await db
          .collection("users")
          .where("username", "==", username)
          .limit(1)
          .get();

        if (!snap.empty) {
          user = snap.docs[0].data() || {};
        }
      }

      if (!user) {
        return sendHtml(
          res,
          404,
          buildHtml({
            title: "المستخدم غير موجود | منصة إنالة",
            description: "عذراً، هذا الحساب غير موجود.",
            canonicalUrl: `/user/${username}`,
            noIndex: true,
            bodyHtml: "<h1>المستخدم غير موجود</h1>",
          }),
        );
      }
      if (user.userType === "buyer") {
        return sendHtml(
          res,
          404,
          buildHtml({
            title: "الملف غير متاح | منصة إنالة",
            description: "هذا الملف الشخصي غير متاح للفهرسة العامة.",
            canonicalUrl: `/user/${username}`,
            noIndex: true,
            bodyHtml: "<h1>الملف غير متاح</h1>",
          }),
        );
      }

      const fullName = user.fullName || user.name || user.username;
      const title = user.jobTitle
        ? `${fullName} | ${user.jobTitle} على إنالة`
        : `${fullName} | مستقل على إنالة`;
      const description = user.about
        ? truncateText(user.about, 155)
        : `تصفح خدمات ${fullName} وخبراته على منصة إنالة للخدمات الإدارية والمهنية.`;
      const avatar =
        resolvePublicImage(user.profileImage) ||
        resolvePublicImage(user.avatarUrl) ||
        resolvePublicImage(user.photoURL) ||
        DEFAULT_OG_IMAGE;

      const personSchema = {
        "@type": "Person",
        name: fullName,
        alternateName: user.username !== fullName ? user.username : undefined,
        jobTitle: user.jobTitle || undefined,
        description: user.about ? truncateText(user.about, 300) : undefined,
        image: avatar,
        url: absoluteUrl(`/user/${username}`),
      };

      const profilePageSchema = {
        "@context": "https://schema.org",
        "@type": "ProfilePage",
        name: `${fullName} | ملف مقدم الخدمة على إنالة`,
        url: absoluteUrl(`/user/${username}`),
        inLanguage: "ar-SA",
        mainEntity: personSchema,
      };

      const breadcrumbSchema = buildBreadcrumbSchema([
        { name: "الرئيسية", url: "/" },
        { name: "مقدمو الخدمات", url: "/categories" },
        { name: fullName, url: `/user/${username}` },
      ]);

      const bodyHtml = `
        <h1>${escapeHtml(fullName)}</h1>
        ${
          user.jobTitle
            ? `<div class="meta"><span>${escapeHtml(user.jobTitle)}</span></div>`
            : ""
        }
        ${user.about ? `<div class="desc">${escapeHtml(user.about)}</div>` : ""}
        <a href="${absoluteUrl(`/user/${username}`)}" class="btn">زيارة الملف الشخصي للمستقل</a>
      `;

      return sendHtml(
        res,
        200,
        buildHtml({
          title,
          description,
          canonicalUrl: `/user/${username}`,
          ogImage: avatar,
          ogType: "profile",
          schemas: [profilePageSchema, breadcrumbSchema],
          bodyHtml,
        }),
      );
    }

    // 3. Category Page
    const categoryMatch = path.match(/^\/category\/([a-zA-Z0-9_-]+)$/);
    if (categoryMatch) {
      const categoryId = categoryMatch[1];
      const seo = CATEGORY_SEO[categoryId];
      if (!seo) {
        return sendHtml(
          res,
          404,
          buildHtml({
            title: "التصنيف غير موجود | منصة إنالة",
            description: "التصنيف المطلوب غير متاح على منصة إنالة.",
            canonicalUrl: `/category/${categoryId}`,
            noIndex: true,
            bodyHtml: "<h1>التصنيف غير موجود</h1>",
          }),
        );
      }

      const breadcrumbSchema = buildBreadcrumbSchema([
        { name: "الرئيسية", url: "/" },
        { name: "التصنيفات", url: "/categories" },
        { name: seo.h1, url: `/category/${categoryId}` },
      ]);
      const faqSchema = buildFAQSchema(seo.faqs);
      const collectionSchema = {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: seo.h1,
        description: seo.description,
        url: absoluteUrl(`/category/${categoryId}`),
        isPartOf: {
          "@type": "WebSite",
          name: "منصة إنالة الإدارية",
          url: SITE_BASE_URL,
        },
        inLanguage: "ar-SA",
      };

      const faqsHtml =
        Array.isArray(seo.faqs) && seo.faqs.length
          ? `<h2>الأسئلة الشائعة ودليل ${escapeHtml(seo.h1)}</h2>${seo.faqs
              .map(
                (f) =>
                  `<div class="faq"><h3>${escapeHtml(f.question)}</h3><p>${escapeHtml(f.answer)}</p></div>`,
              )
              .join("")}`
          : "";

      const bodyHtml = `
        <nav style="font-size: 13px; color: #64748b; margin-bottom: 16px;">
          <a href="${SITE_BASE_URL}/" style="color: #346888; text-decoration: none;">الرئيسية</a> &gt;
          <a href="${SITE_BASE_URL}/categories" style="color: #346888; text-decoration: none;">التصنيفات</a> &gt;
          <span>${escapeHtml(seo.h1)}</span>
        </nav>
        <h1>${escapeHtml(seo.h1)}</h1>
        <p class="desc">${escapeHtml(seo.description)}</p>
        ${faqsHtml}
        <a href="${absoluteUrl(`/category/${categoryId}`)}" class="btn">تصفح كافة الخدمات</a>
      `;

      return sendHtml(
        res,
        200,
        buildHtml({
          title: seo.title,
          description: seo.description,
          canonicalUrl: `/category/${categoryId}`,
          schemas: [breadcrumbSchema, collectionSchema, faqSchema],
          bodyHtml,
        }),
      );
    }

    // 3.1 Blog Listing
    if (path === "/blog") {
      const breadcrumbSchema = buildBreadcrumbSchema([
        { name: "الرئيسية", url: "/" },
        { name: "المدونة", url: "/blog" },
      ]);
      const collectionSchema = {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: "مدونة إنالة للأعمال والخدمات الإدارية",
        description:
          "مقالات وأدلة عملية وإجابات متخصصة للشركات والمنشآت السعودية في مجالات الخدمات الإدارية، الموارد البشرية، المحاسبة، والحوكمة.",
        url: absoluteUrl("/blog"),
        isPartOf: {
          "@type": "WebSite",
          name: "منصة إنالة الإدارية",
          url: SITE_BASE_URL,
        },
        inLanguage: "ar-SA",
      };

      const articlesHtml = Object.values(BLOG_ARTICLES_DATA)
        .map(
          (art) => `
          <div style="margin-bottom: 24px; padding-bottom: 16px; border-bottom: 1px solid #e2e8f0;">
            <h2 style="font-size: 18px; margin-bottom: 8px;"><a href="${absoluteUrl(`/blog/${art.slug}`)}" style="color: #0e3359; text-decoration: none;">${escapeHtml(art.title)}</a></h2>
            <p style="color: #64748b; font-size: 14px; margin-bottom: 8px;">${escapeHtml(art.summary)}</p>
            <span style="font-size: 12px; color: #346888; font-weight: bold;">المحور: ${escapeHtml(art.pillarName)}</span>
          </div>
        `,
        )
        .join("");

      const bodyHtml = `
        <nav style="font-size: 13px; color: #64748b; margin-bottom: 16px;">
          <a href="${SITE_BASE_URL}/" style="color: #346888; text-decoration: none;">الرئيسية</a> &gt;
          <span>المدونة</span>
        </nav>
        <h1>مدونة إنالة للأعمال والخدمات الإدارية</h1>
        <p class="desc">أدلة عملية، مقارنات تشغيلية، وإجابات نظامية مبنية على واقع السوق السعودي لمساعدة أصحاب المنشآت ورواد الأعمال على اتخاذ القرارات الصحيحة.</p>
        <div class="articles-list">
          ${articlesHtml}
        </div>
        <br/>
        <a href="${SITE_BASE_URL}/" class="btn">زيارة المنصة الرئيسية</a>
      `;

      return sendHtml(
        res,
        200,
        buildHtml({
          title: "مدونة إنالة | أدلة ومقالات في الخدمات الإدارية والمهنية",
          description:
            "مقالات وأدلة عملية في الخدمات الإدارية، الموارد البشرية، المحاسبة، الحوكمة، والمعاملات الإلكترونية في السعودية.",
          canonicalUrl: "/blog",
          schemas: [breadcrumbSchema, collectionSchema],
          bodyHtml,
        }),
      );
    }

    // 3.2 Blog Article Page
    const blogMatch = path.match(/^\/blog\/([a-zA-Z0-9_-]+)$/);
    if (blogMatch) {
      const slug = blogMatch[1];
      const article = BLOG_ARTICLES_DATA[slug];
      if (!article) {
        return sendHtml(
          res,
          404,
          buildHtml({
            title: "المقال غير موجود | مدونة إنالة",
            description: "المقال المطلوب غير متاح على مدونة إنالة.",
            canonicalUrl: `/blog/${slug}`,
            noIndex: true,
            bodyHtml:
              "<h1>المقال غير موجود</h1><p>عذراً، لم نتمكن من العثور على هذا المقال.</p>",
          }),
        );
      }

      const breadcrumbSchema = buildBreadcrumbSchema([
        { name: "الرئيسية", url: "/" },
        { name: "المدونة", url: "/blog" },
        { name: article.pillarName, url: `/category/${article.pillarId}` },
        { name: article.title, url: `/blog/${article.slug}` },
      ]);

      const articleSchema = {
        "@context": "https://schema.org",
        "@type": "Article",
        headline: article.title,
        description: article.description || article.summary,
        url: absoluteUrl(`/blog/${article.slug}`),
        mainEntityOfPage: {
          "@type": "WebPage",
          "@id": absoluteUrl(`/blog/${article.slug}`),
        },
        image: DEFAULT_OG_IMAGE,
        datePublished: article.publishedAt,
        dateModified: article.publishedAt,
        author: {
          "@type": "Organization",
          name: "فريق تحرير إنالة",
          url: SITE_BASE_URL,
        },
        publisher: {
          "@type": "Organization",
          name: "منصة إنالة",
          url: SITE_BASE_URL,
          logo: {
            "@type": "ImageObject",
            url: `${SITE_BASE_URL}/logo.webp`,
          },
        },
        inLanguage: "ar-SA",
      };

      const faqSchema = buildFAQSchema(article.faqs);

      const faqsHtml =
        Array.isArray(article.faqs) && article.faqs.length
          ? `<h2>الأسئلة الشائعة</h2>${article.faqs
              .map(
                (f) =>
                  `<div class="faq"><h3>${escapeHtml(f.question)}</h3><p>${escapeHtml(f.answer)}</p></div>`,
              )
              .join("")}`
          : "";

      const bodyHtml = `
        <nav style="font-size: 13px; color: #64748b; margin-bottom: 16px;">
          <a href="${SITE_BASE_URL}/" style="color: #346888; text-decoration: none;">الرئيسية</a> &gt;
          <a href="${SITE_BASE_URL}/blog" style="color: #346888; text-decoration: none;">المدونة</a> &gt;
          <span>${escapeHtml(article.title)}</span>
        </nav>
        <h1>${escapeHtml(article.title)}</h1>
        <div style="background: #f1f5f9; padding: 16px; border-radius: 8px; border-right: 4px solid #346888; margin-bottom: 24px;">
          <strong>خلاصة الإجابة:</strong> ${escapeHtml(article.summary)}
        </div>
        <p class="desc">${escapeHtml(article.description)}</p>
        ${faqsHtml}
        <br/>
        <a href="${SITE_BASE_URL}/category/all-services" class="btn">تصفح الخدمات الإدارية والمهنية</a>
      `;

      return sendHtml(
        res,
        200,
        buildHtml({
          title: article.seoTitle || article.title,
          description: article.description || article.summary,
          canonicalUrl: `/blog/${article.slug}`,
          ogType: "article",
          schemas: [breadcrumbSchema, articleSchema, faqSchema].filter(Boolean),
          bodyHtml,
        }),
      );
    }

    // 4. Home (and unknown public paths → home snapshot for bots)
    if (path === "/" || path === "") {
      const organizationSchema = {
        "@context": "https://schema.org",
        "@type": "Organization",
        name: "منصة إنالة",
        alternateName: [
          "إنالة",
          "Enalah",
          "منصة إنالة الإدارية",
          "Enalah Administrative Platform",
        ],
        legalName: "شركة إنالة الإدارية",
        taxID: "312852606400003",
        url: SITE_BASE_URL,
        logo: `${SITE_BASE_URL}/logo.png`,
        description: HOME_SEO.description,
        contactPoint: {
          "@type": "ContactPoint",
          contactType: "customer service",
          availableLanguage: ["ar"],
        },
      };

      const webSiteSchema = {
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: "منصة إنالة الإدارية",
        alternateName: "إنالة",
        url: SITE_BASE_URL,
        inLanguage: "ar-SA",
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${SITE_BASE_URL}/categories?search={search_term_string}`,
          },
          "query-input": "required name=search_term_string",
        },
      };

      const homeFaqSchema = buildFAQSchema(HOME_FAQS);
      const webPageSchema = {
        "@context": "https://schema.org",
        "@type": "WebPage",
        name: HOME_SEO.title,
        description: HOME_SEO.description,
        url: `${SITE_BASE_URL}/`,
        isPartOf: {
          "@type": "WebSite",
          name: "منصة إنالة الإدارية",
          url: SITE_BASE_URL,
        },
        inLanguage: "ar-SA",
      };

      const homeBody = `
        <h1>${escapeHtml(HOME_SEO.h1)}<br/><span style="font-size:0.7em;font-weight:600;color:#346888;">${escapeHtml(HOME_SEO.h1Support)}</span></h1>
        <p class="desc">${escapeHtml(HOME_SEO.description)}</p>
        <h2>الأسئلة الشائعة</h2>
        ${HOME_FAQS.map(
          (faq) =>
            `<div class="faq"><h3>${escapeHtml(faq.question)}</h3><p>${escapeHtml(faq.answer)}</p></div>`,
        ).join("")}
        <br/>
        <a href="${SITE_BASE_URL}/" class="btn">زيارة المنصة</a>
      `;

      return sendHtml(
        res,
        200,
        buildHtml({
          title: HOME_SEO.title,
          description: HOME_SEO.description,
          canonicalUrl: "/",
          schemas: [
            organizationSchema,
            webSiteSchema,
            webPageSchema,
            homeFaqSchema,
          ],
          bodyHtml: homeBody,
        }),
      );
    }

    // Unknown path for prerender → 404 noindex (avoid indexing arbitrary URLs)
    return sendHtml(
      res,
      404,
      buildHtml({
        title: "الصفحة غير موجودة | منصة إنالة",
        description: "الصفحة المطلوبة غير متاحة على منصة إنالة.",
        canonicalUrl: path,
        noIndex: true,
        bodyHtml: "<h1>الصفحة غير موجودة</h1>",
      }),
    );
  } catch (error) {
    console.error("Prerender Error:", error);
    return res.status(500).send("<h1>Internal Server Error</h1>");
  }
};
