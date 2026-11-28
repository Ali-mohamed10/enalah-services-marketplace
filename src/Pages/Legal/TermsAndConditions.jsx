import { Link } from "react-router-dom";
import { HiHome, HiChevronRight } from "react-icons/hi";
import SEO from "../../Components/SEO/SEO";
import { pagesSeoConfig } from "../../data/seoConfig";

const TermsAndConditions = () => {
  const sections = [
    {
      id: 1,
      title: "نظرة عامة على الاتفاقية",
      content:
        "تشكل هذه الشروط والأحكام اتفاقية ملزمة قانوناً بينك وبين منصة إنالة للإدارة. باستخدامك للمنصة، فإنك تقر بأنك قد قرأت وفهمت ووافقت على الالتزام بهذه الشروط. إذا كنت لا توافق على هذه الشروط، يجب عليك عدم استخدام المنصة.",
    },
    {
      id: 2,
      title: "الأهلية",
      content:
        "باستخدام المنصة، فإنك تقر وتضمن أنك: لا تقل عن 18 عاماً أو سن الرشد القانوني في ولايتك القضائية، لديك الأهلية القانونية لإبرام عقد ملزم، غير محظور من استخدام المنصة بموجب القوانين المعمول بها، وأن جميع المعلومات التي تقدمها دقيقة وحديثة وكاملة.",
    },
    {
      id: 3,
      title: "مسؤوليات الحساب",
      content:
        "أنت مسؤول وحدك عن الحفاظ على سرية بيانات اعتماد حسابك وعن جميع الأنشطة التي تحدث تحت حسابك. يجب عليك إخطارنا فوراً بأي استخدام غير مصرح به لحسابك. لن نكون مسؤولين عن أي خسارة أو ضرر ناتج عن فشلك في الامتثال لهذه الالتزامات الأمنية.",
    },
    {
      id: 4,
      title: "استخدام المنصة",
      content:
        "توافق على استخدام المنصة فقط للأغراض القانونية ووفقاً لهذه الشروط. توافق على عدم: انتهاك أي قانون معمول به، التعدي على حقوق الملكية الفكرية، نقل أي محتوى ضار أو مسيء، الانخراط في ممارسات احتيالية أو خادعة، التدخل في المنصة أو تعطيلها، أو استخدام أنظمة آلية لاستخراج البيانات.",
    },
    {
      id: 5,
      title: "الدفع والمبيعات",
      content:
        "تتم معالجة جميع المعاملات عبر PayTabs. تحتفظ المنصة بعمولة 10% من إجمالي قيمة المعاملة لكل عملية بيع ناجحة. يتم خصم هذه العمولة تلقائياً من أرباح البائع. يتم الاحتفاظ بالمدفوعات في حساب ضمان حتى يؤكد المشتري استلام الخدمة ورضاه عنها.",
    },
    {
      id: 6,
      title: "سحب الأرباح",
      content:
        "يمكن للبائعين طلب سحب الأموال المتاحة بشرط تقديم معلومات الحساب البنكي الدقيقة. تتم معالجة السحوبات عبر PayTabs أو المراجعة اليدوية. قد تطبق حدود دنيا للسحب. تحتفظ المنصة بالحق في حجب السحوبات إذا اشتبه في الاحتيال أو انتهاكات السياسة.",
    },
    {
      id: 7,
      title: "الأنشطة المحظورة",
      content:
        "يُحظر بشكل صارم: نشر محتوى كاذب أو مضلل، انتحال شخصية شخص آخر، مضايقة أو تهديد المستخدمين الآخرين، تحميل فيروسات أو برامج ضارة، التلاعب بهيكل الرسوم، الانخراط في غسيل الأموال، التماس المستخدمين للتعامل خارج المنصة، أو إنشاء حسابات متعددة للتلاعب بالتقييمات. قد يؤدي الانتهاك إلى إنهاء الحساب فوراً.",
    },
    {
      id: 8,
      title: "حل النزاعات والإلغاءات",
      content:
        "في حالة نزاع بين المشتري والبائع، أو في حالات إلغاء الخدمة، يحتفظ فريق الإدارة بالحق في مراجعة جميع الأدلة، بما في ذلك الاتصالات وسجل المعاملات والوثائق الداعمة، لتحديد الحل المناسب. قرار فريق الإدارة بشأن المبالغ المستردة أو تخصيص الأموال أو العقوبات يكون نهائياً وملزماً. هذه العملية مصممة لمنع الاحتيال وضمان العدالة لجميع الأطراف.",
    },
    {
      id: 9,
      title: "القانون الحاكم",
      content:
        "تخضع هذه الشروط وتُفسر وفقاً لقوانين المملكة العربية السعودية. سيتم رفع أي إجراء قانوني ناشئ عن هذه الشروط حصرياً في المحاكم الموجودة في المملكة العربية السعودية.",
    },
    {
      id: 10,
      title: "إنهاء الحسابات",
      content:
        "يجوز لنا إنهاء أو تعليق حسابك ووصولك إلى المنصة فوراً، دون إشعار مسبق، لأي سبب، بما في ذلك انتهاك هذه الشروط، النشاط الاحتيالي أو غير القانوني، طلبات من جهات إنفاذ القانون، أو مشاكل تقنية أو أمنية غير متوقعة.",
    },
  ];

  return (
    <div className="min-h-screen bg-linear-to-b from-gray-50 to-white">
      <SEO 
        title={pagesSeoConfig.legal.terms.title}
        description={pagesSeoConfig.legal.terms.description}
        keywords={pagesSeoConfig.legal.terms.keywords}
        canonicalUrl="/terms"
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
            <span className="text-gray-900 font-medium">الشروط والأحكام</span>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-5xl mx-auto px-4 py-12">
        <div className="animate-fade-up">
          {/* Header */}
          <div className="text-center mb-12">
            <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              الشروط والأحكام
            </h1>
            <p className="text-gray-600">آخر تحديث: يناير 2025</p>
          </div>

          {/* Content */}
          <div className="bg-white rounded-2xl shadow-xl p-8 md:p-12 space-y-8">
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
                للأسئلة أو المخاوف المتعلقة بهذه الشروط والأحكام، يرجى الاتصال
                بنا على:
              </p>
              <div className="bg-gray-50 p-6 rounded-lg border border-gray-200">
                <p className="text-gray-800 font-semibold mb-2">
                  منصة إنالة للإدارة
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
                  تويتر:{" "}
                  <a
                    href="https://x.com/Enalah_Com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:underline"
                  >
                    @Enalah_Com
                  </a>
                </p>
              </div>
            </section>

            {/* Amendments */}
            <section className="border-t border-gray-200 pt-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">
                التعديلات
              </h2>
              <p className="text-gray-700 leading-relaxed">
                نحتفظ بالحق في تعديل أو استبدال هذه الشروط في أي وقت. إذا كان
                التعديل جوهرياً، سنقدم إشعاراً قبل 30 يوماً على الأقل قبل سريان
                الشروط الجديدة. من خلال الاستمرار في الوصول إلى المنصة أو
                استخدامها بعد سريان التعديلات، فإنك توافق على الالتزام بالشروط
                المعدلة.
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TermsAndConditions;
