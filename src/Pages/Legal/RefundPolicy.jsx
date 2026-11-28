import { Link } from "react-router-dom";
import { HiHome, HiChevronRight } from "react-icons/hi";
import SEO from "../../Components/SEO/SEO";
import { pagesSeoConfig } from "../../data/seoConfig";

const RefundPolicy = () => {
  const sections = [
    {
      id: 1,
      title: "المقدمة",
      content:
        "نحن في منصة إنالة نسعى لتقديم أفضل تجربة لعملائنا. توضح هذه السياسة شروط الاستبدال والاسترجاع واسترداد الأموال للخدمات المشتراة عبر المنصة.",
    },
    {
      id: 2,
      title: "طبيعة الخدمات",
      content:
        "نظراً لأن منصة إنالة توفر خدمات رقمية وإدارية، فإن طبيعة هذه الخدمات قد تختلف عن المنتجات المادية. يتم تحديد شروط الاسترجاع بناءً على حالة تنفيذ الخدمة.",
    },
    {
      id: 3,
      title: "حالات استرداد الأموال",
      content:
        "يحق للمشتري طلب استرداد الأموال في الحالات التالية: إذا لم يبدأ البائع في تنفيذ الخدمة خلال الوقت المحدد، إذا كانت الخدمة المقدمة لا تطابق الوصف المذكور في صفحة الخدمة، أو إذا تم إلغاء الطلب من قبل البائع.",
    },
    {
      id: 4,
      title: "عملية الاسترجاع",
      content:
        "عند الموافقة على طلب الاسترجاع، يتم إعادة المبلغ إلى محفظة المشتري في المنصة أو إلى الوسيلة التي تم الدفع بها (حسب الحالة). قد تستغرق عملية التحويل البنكي من 7 إلى 14 يوم عمل حسب سياسة البنك.",
    },
    {
      id: 5,
      title: "الاستبدال",
      content:
        "يمكن للمشتري طلب تعديلات على الخدمة بما يتوافق مع ما تم الاتفاق عليه في وصف الخدمة. في حال رغبة المشتري في استبدال الخدمة بأخرى، يجب إلغاء الطلب الحالي (إذا سمحت الشروط) وتقديم طلب جديد.",
    },
  ];

  return (
    <div className="min-h-screen bg-linear-to-b from-gray-50 to-white">
      <SEO 
        title={pagesSeoConfig.legal.refund.title}
        description={pagesSeoConfig.legal.refund.description}
        keywords={pagesSeoConfig.legal.refund.keywords}
        canonicalUrl="/refund-policy"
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
            <span className="text-gray-900 font-medium">سياسة الاستبدال والاسترجاع</span>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-5xl mx-auto px-4 py-12">
        <div className="animate-fade-up">
          {/* Header */}
          <div className="text-center mb-12">
            <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              سياسة الاستبدال والاسترجاع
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

            {/* Contact Information */}
            <section className="border-t border-gray-200 pt-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">
                معلومات التواصل
              </h2>
              <p className="text-gray-700 leading-relaxed mb-3">
                إذا كان لديك أي استفسار بخصوص سياسة الاسترجاع، يرجى التواصل معنا:
              </p>
              <div className="bg-gray-50 p-6 rounded-lg border border-gray-200">
                <p className="text-gray-800 font-semibold mb-2">
                  دعم عملاء منصة إنالة
                </p>
                <p className="text-gray-700">
                  البريد الإلكتروني:{" "}
                  <a
                    href="mailto:info@enalink.sa"
                    className="text-primary hover:underline"
                  >
                    info@enalink.sa
                  </a>
                </p>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RefundPolicy;
