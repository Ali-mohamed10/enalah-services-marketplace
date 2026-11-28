import { Link } from "react-router-dom";
import { HiHome, HiChevronRight } from "react-icons/hi";
import SEO from "../../Components/SEO/SEO";
import { pagesSeoConfig } from "../../data/seoConfig";

const ComplaintsPolicy = () => {
  const sections = [
    {
      id: 1,
      title: "المقدمة",
      content:
        "رضا عملائنا هو أولويتنا. توضح هذه السياسة آلية التعامل مع الشكاوى والمقترحات المقدمة من مستخدمي منصة إنالة.",
    },
    {
      id: 2,
      title: "قنوات استقبال الشكاوى",
      content:
        "نستقبل شكاواكم ومقترحاتكم عبر القنوات التالية: البريد الإلكتروني الرسمي، صفحة 'تواصل معنا' على المنصة، أو عبر حساباتنا الموثقة في وسائل التواصل الاجتماعي.",
    },
    {
      id: 3,
      title: "آلية معالجة الشكوى",
      content:
        "بمجرد استلام الشكوى، يتم تسجيلها وإرسال تأكيد بالاستلام للمستخدم. يلتزم فريق الدعم بمراجعة الشكوى والرد عليها خلال مدة لا تتجاوز 48 ساعة عمل.",
    },
    {
      id: 4,
      title: "المقترحات",
      content:
        "نرحب بكافة المقترحات التي تساهم في تطوير المنصة وتحسين تجربة المستخدم. يتم دراسة كافة المقترحات من قبل الفريق التقني والإداري واتخاذ اللازم بشأنها.",
    },
    {
      id: 5,
      title: "الشفافية",
      content:
        "نلتزم بالتعامل مع كافة الشكاوى بجدية وشفافية تامة، ونعمل على حل النزاعات بين البائع والمشتري بما يضمن حقوق الطرفين وفقاً لاتفاقية الاستخدام.",
    },
  ];

  return (
    <div className="min-h-screen bg-linear-to-b from-gray-50 to-white">
      <SEO 
        title={pagesSeoConfig.legal.complaintsPolicy.title}
        description={pagesSeoConfig.legal.complaintsPolicy.description}
        keywords={pagesSeoConfig.legal.complaintsPolicy.keywords}
        canonicalUrl="/complaints-policy"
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
            <span className="text-gray-900 font-medium">سياسة الشكاوى والمقترحات</span>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-5xl mx-auto px-4 py-12">
        <div className="animate-fade-up">
          {/* Header */}
          <div className="text-center mb-12">
            <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              سياسة الشكاوى والمقترحات
            </h1>
            <p className="text-gray-600">آخر تحديث: مايو 2026</p>
          </div>

          {/* Content */}
          <div className="bg-white rounded-2xl shadow-xl p-8 md:p-12 space-y-8" dir="rtl">
            {sections.map((section) => (
              <section key={section.id}>
                <h2 className="text-2xl font-bold text-gray-900 mb-4">
                  {section.id}. {section.title}
                </h2>
                <p className="text-gray-700 leading-relaxed text-lg">
                  {section.content}
                </p>
              </section>
            ))}

            {/* Contact Card */}
            <div className="bg-blue-50 p-8 rounded-2xl border border-blue-100 mt-8">
              <h3 className="text-xl font-bold text-blue-900 mb-2">لتقديم شكوى أو مقترح</h3>
              <p className="text-blue-800 mb-4">يرجى مراسلتنا مباشرة على البريد الإلكتروني:</p>
              <a 
                href="mailto:info@enalink.sa" 
                className="text-2xl font-bold text-blue-600 hover:underline"
              >
                info@enalink.sa
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ComplaintsPolicy;
