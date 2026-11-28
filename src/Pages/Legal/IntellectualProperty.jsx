import { Link } from "react-router-dom";
import { HiHome, HiChevronRight } from "react-icons/hi";
import SEO from "../../Components/SEO/SEO";
import { pagesSeoConfig } from "../../data/seoConfig";

const IntellectualProperty = () => {
  const sections = [
    {
      id: 1,
      title: "ملكية محتوى المنصة",
      content:
        "ما لم يُذكر خلاف ذلك، فإن المنصة وجميع محتوياتها ووظائفها، بما في ذلك النصوص والرسومات والشعارات والصور والمقاطع الصوتية والبرمجيات وعناصر التصميم، هي ملكية حصرية لمنصة إنالة للإدارة أو مرخصيها ومحمية بموجب قوانين حقوق النشر والعلامات التجارية وبراءات الاختراع الدولية. لا تُمنح لك أي حقوق سوى ما هو منصوص عليه صراحة في هذه السياسة.",
    },
    {
      id: 2,
      title: "المحتوى الذي ينشئه المستخدم",
      content:
        "تحتفظ بملكية أي محتوى تقدمه أو تنشره على المنصة. ومع ذلك، بتقديم المحتوى، فإنك تمنح الشركة ترخيصاً عالمياً وغير حصري ومجاني ودائم وقابل للإلغاء وقابل للترخيص من الباطن لاستخدام وإعادة إنتاج وتوزيع وعرض هذا المحتوى فيما يتعلق بالمنصة وعمليات الشركة. تقر وتضمن أنك تمتلك جميع الحقوق اللازمة لتقديم المحتوى وأنه لا ينتهك حقوق الملكية الفكرية لأي طرف ثالث.",
    },
    {
      id: 3,
      title: "ترخيص استخدام المنصة",
      content:
        "تمنحك الشركة ترخيصاً محدوداً وغير حصري وغير قابل للنقل وقابل للإلغاء للوصول إلى المنصة واستخدامها فقط لاستخدامك الشخصي غير التجاري أو لأغراض العمل الداخلية. لا يتضمن هذا الترخيص أي حق في: إعادة بيع المنصة أو المحتوى، جمع قوائم المنتجات أو الأسعار، إجراء استخدامات مشتقة، أو استخدام أي تقنيات لاستخراج البيانات. يُحظر صراحة نسخ أو إعادة إنتاج أو توزيع أو تعديل محتوى الشركة دون موافقة كتابية مسبقة.",
    },
    {
      id: 4,
      title: "مطالبات انتهاك حقوق النشر",
      content:
        "إذا كنت تعتقد أن أي محتوى على المنصة ينتهك حقوق النشر الخاصة بك، يمكنك تقديم إشعار يتضمن: توقيعك (مادي أو إلكتروني)، تحديد العمل المحمي بحقوق النشر، تحديد المادة المدعى انتهاكها، معلومات الاتصال الخاصة بك، بيان بحسن النية، وبيان بدقة المعلومات. نحتفظ بسياسة إنهاء حسابات المنتهكين المتكررين.",
    },
    {
      id: 5,
      title: "العلامات التجارية",
      content:
        '"إنالة" وشعار إنالة والعلامات الأخرى المستخدمة على المنصة هي علامات تجارية أو علامات تجارية مسجلة لمنصة إنالة للإدارة. لا يُمنح لك أي حق أو ترخيص لاستخدام أي علامات تجارية دون موافقتنا الكتابية المسبقة. أي استخدام غير مصرح به للعلامات التجارية محظور بشكل صارم وقد ينتهك قوانين حقوق النشر والعلامات التجارية.',
    },
    {
      id: 6,
      title: "القيود على الاستخدام",
      content:
        "لا يجوز تفسير أي شيء في هذه السياسة أو على المنصة على أنه يمنح، ضمنياً أو بأي طريقة أخرى، أي ترخيص أو حق لاستخدام أي ملكية فكرية معروضة على المنصة دون إذن كتابي صريح من الشركة أو المالك المعني. تراقب الشركة بنشاط حقوق الملكية الفكرية الخاصة بها وتنفذها بالكامل وفقاً للقانون.",
    },
    {
      id: 7,
      title: "الإبلاغ عن الانتهاكات",
      content:
        "إذا كنت تعتقد أن أي محتوى على المنصة ينتهك حقوق الملكية الفكرية الخاصة بك أو حقوق طرف ثالث، يرجى الإبلاغ عنه فوراً. نأخذ حقوق الملكية الفكرية على محمل الجد وسنحقق في جميع المطالبات بسرعة ونتخذ الإجراءات المناسبة حسب الضرورة. يرجى تقديم معلومات مفصلة حول الانتهاك المزعوم.",
    },
  ];

  return (
    <div className="min-h-screen bg-linear-to-b from-gray-50 to-white">
      <SEO 
        title={pagesSeoConfig.legal.copyright.title}
        description={pagesSeoConfig.legal.copyright.description}
        keywords={pagesSeoConfig.legal.copyright.keywords}
        canonicalUrl="/copyright"
      />
      {/* Breadcrumb */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-5xl mx-auto px-4 py-4">
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Link
              to="/"
              className="flex items-center gap-1 hover:text-primary transition-colors"
            >
              <HiHome className="w-4 h-4" />
              <span>الرئيسية</span>
            </Link>
            <HiChevronRight className="w-4 h-4" />
            <span className="text-gray-900 font-medium">
              حقوق الملكية الفكرية
            </span>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-5xl mx-auto px-4 py-12">
        <div className="animate-fade-up">
          {/* Header */}
          <div className="text-center mb-12">
            <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              حقوق الملكية الفكرية
            </h1>
            <p className="text-gray-600">آخر تحديث: ديسمبر 2025</p>
          </div>

          {/* Content */}
          <div className="bg-white rounded-2xl shadow-xl p-8 md:p-12 space-y-8">
            {/* Introduction */}
            <section>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">المقدمة</h2>
              <p className="text-gray-700 leading-relaxed">
                تحكم سياسة حقوق الملكية الفكرية هذه ملكية واستخدام وحماية
                الملكية الفكرية على منصة إنالة للإدارة. جميع مستخدمي المنصة، بما
                في ذلك المشترين والبائعين والزوار، ملزمون بهذه السياسة.
                باستخدامك للمنصة، فإنك تقر وتوافق على احترام جميع حقوق الملكية
                الفكرية كما هو موضح هنا.
              </p>
            </section>

            {sections.map((section) => (
              <section key={section.id}>
                <h2 className="text-2xl font-bold text-gray-900 mb-4">
                  {section.id}. {section.title}
                </h2>
                <p className="text-gray-700 leading-relaxed">
                  {section.content}
                </p>
              </section>
            ))}

            {/* Contact Information */}
            <section className="border-t border-gray-200 pt-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">
                {sections.length + 1}. معلومات التواصل
              </h2>
              <p className="text-gray-700 leading-relaxed mb-3">
                لمطالبات انتهاك حقوق النشر أو نزاعات العلامات التجارية أو مخاوف
                الملكية الفكرية الأخرى، يرجى الاتصال بقسمنا القانوني على:
              </p>
              <div className="bg-gray-50 p-6 rounded-lg border border-gray-200">
                <p className="text-gray-800 font-semibold mb-2">
                  منصة إنالة للإدارة - القسم القانوني
                </p>
                <p className="text-gray-700">
                  البريد الإلكتروني:{" "}
                  <a
                    href="mailto:Info@admin-help.sa"
                    className="text-primary hover:underline"
                  >
                    info@enalink.sa
                  </a>
                </p>
                <p className="text-gray-700">
                  عنوان الموضوع: "مطالبة الملكية الفكرية"
                </p>
                <p className="text-gray-700 mt-3 text-sm italic">
                  يرجى تضمين جميع المعلومات المطلوبة كما هو موضح في القسم 4
                  لمطالبات حقوق النشر أو تقديم معلومات مفصلة لمسائل الملكية
                  الفكرية الأخرى.
                </p>
              </div>
            </section>

            {/* Disclaimer */}
            <section className="border-t border-gray-200 pt-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">
                إخلاء المسؤولية
              </h2>
              <p className="text-gray-700 leading-relaxed">
                يتم توفير هذه السياسة لأغراض إعلامية ولا تشكل مشورة قانونية.
                تحتفظ الشركة بالحق في تعديل هذه السياسة في أي وقت. يشكل
                الاستخدام المستمر للمنصة بعد أي تغييرات قبولاً لتلك التغييرات.
                للأسئلة القانونية المحددة المتعلقة بالملكية الفكرية، يرجى
                استشارة محامٍ مؤهل.
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};

export default IntellectualProperty;
