import { Link } from "react-router-dom";
import { HiHome, HiChevronRight } from "react-icons/hi";
import SEO from "../../Components/SEO/SEO";
import { pagesSeoConfig } from "../../data/seoConfig";

const PrivacyPolicy = () => {
  const sections = [
    {
      id: 1,
      title: "المقدمة",
      content:
        "مرحباً بك في منصة إنالة للإدارة. نحن ملتزمون بحماية معلوماتك الشخصية وخصوصيتك. توضح سياسة الخصوصية هذه كيفية جمع واستخدام وحماية بياناتك عند استخدام منصتنا. باستخدامك للمنصة، فإنك توافق على شروط هذه السياسة.",
    },
    {
      id: 2,
      title: "المعلومات التي نجمعها",
      content:
        "نجمع المعلومات الشخصية التي تقدمها طوعاً عند التسجيل، بما في ذلك: الاسم الكامل واسم المستخدم، البريد الإلكتروني، رقم الهاتف، الصورة الشخصية والمسمى الوظيفي، معلومات الدفع (تُعالج بأمان عبر PayTabs)، وتفاصيل الحساب البنكي للسحوبات. كما نجمع تلقائياً معلومات عن جهازك وسلوك التصفح.",
    },
    {
      id: 3,
      title: "كيفية استخدام بياناتك",
      content:
        "نستخدم معلوماتك لتسهيل إنشاء الحساب والمصادقة، معالجة المعاملات المالية، إدارة حسابات المستخدمين وتقديم الدعم، إرسال التحديثات والتنبيهات الأمنية، تطبيق الشروط والأحكام، الاستجابة للطلبات القانونية ومنع الضرر، وتحسين المنصة من خلال التحليلات.",
    },
    {
      id: 4,
      title: "تخزين البيانات والأمان",
      content:
        "نطبق تدابير أمنية تقنية وتنظيمية مناسبة لحماية معلوماتك الشخصية. يتم تخزين بياناتك باستخدام Firebase Firestore مع تشفير معياري. نحتفظ بمعلوماتك الشخصية فقط طالما كان ذلك ضرورياً لتحقيق الأغراض الموضحة في هذه السياسة.",
    },
    {
      id: 5,
      title: "ملفات تعريف الارتباط (Cookies)",
      content:
        "نستخدم ملفات تعريف الارتباط وتقنيات التتبع المماثلة لتتبع النشاط على منصتنا. يمكنك توجيه متصفحك لرفض جميع ملفات تعريف الارتباط، ولكن قد لا تتمكن من استخدام بعض أجزاء المنصة. نستخدم ملفات تعريف الارتباط للمصادقة والتفضيلات والتحليلات.",
    },
    {
      id: 6,
      title: "مشاركة المعلومات",
      content:
        "قد نشارك معلوماتك مع مزودي الخدمات الذين يقدمون خدمات نيابة عنا (مثل PayTabs)، في حالة عمليات الاندماج أو الاستحواذ، بموافقتك، أو عند الالتزام القانوني. لا نبيع معلوماتك الشخصية لأطراف ثالثة.",
    },
    {
      id: 7,
      title: "حقوقك",
      content:
        "لديك الحق في الوصول إلى بياناتك الشخصية والحصول على نسخة منها، تصحيح أو تحديث المعلومات غير الدقيقة، طلب حذف بياناتك الشخصية، تقييد أو الاعتراض على معالجة بياناتك، ونقل البيانات. للممارسة هذه الحقوق، يرجى الاتصال بنا.",
    },
    {
      id: 8,
      title: "خصوصية الأطفال",
      content:
        "منصتنا غير مخصصة للأفراد دون سن 18 عاماً. لا نجمع عن قصد معلومات شخصية من الأطفال دون 18 عاماً. إذا علمنا أننا جمعنا معلومات من طفل دون موافقة الوالدين، سنتخذ خطوات لإزالة تلك المعلومات.",
    },
  ];

  return (
    <div className="min-h-screen bg-linear-to-b from-gray-50 to-white">
      <SEO 
        title={pagesSeoConfig.legal.privacy.title}
        description={pagesSeoConfig.legal.privacy.description}
        keywords={pagesSeoConfig.legal.privacy.keywords}
        canonicalUrl="/privacy"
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
            <span className="text-gray-900 font-medium">سياسة الخصوصية وحماية البيانات</span>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-5xl mx-auto px-4 py-12">
        <div className="animate-fade-up">
          {/* Header */}
          <div className="text-center mb-12">
            <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              سياسة الخصوصية وحماية بيانات المستهلك
            </h1>
            <p className="text-gray-600">آخر تحديث: مايو 2026</p>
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
                إذا كان لديك أسئلة أو مخاوف بشأن سياسة الخصوصية هذه، يرجى
                الاتصال بنا على:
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

            {/* Updates */}
            <section className="border-t border-gray-200 pt-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">
                التحديثات
              </h2>
              <p className="text-gray-700 leading-relaxed">
                قد نقوم بتحديث سياسة الخصوصية هذه من وقت لآخر. سنخطرك بأي
                تغييرات عن طريق نشر السياسة الجديدة على هذه الصفحة. يُنصح
                بمراجعة هذه السياسة بشكل دوري. التغييرات تصبح سارية عند نشرها
                على هذه الصفحة.
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PrivacyPolicy;
