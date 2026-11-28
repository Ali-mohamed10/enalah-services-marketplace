import { Link } from "react-router-dom";
import { HiHome, HiChevronRight } from "react-icons/hi";
import SEO from "../../Components/SEO/SEO";
import { pagesSeoConfig } from "../../data/seoConfig";

const ShippingPolicy = () => {
  const sections = [
    {
      id: 1,
      title: "المقدمة",
      content:
        "توضح هذه السياسة حقوق وواجبات المستهلك فيما يتعلق بعمليات الشحن والتوصيل للخدمات المشتراة عبر منصة إنالة.",
    },
    {
      id: 2,
      title: "آلية التسليم",
      content:
        "بما أن منصة إنالة هي منصة للخدمات الرقمية والإدارية، فإن التسليم يتم بشكل إلكتروني من خلال لوحة تحكم المستخدم في المنصة أو عبر وسائل التواصل المعتمدة داخل المنصة.",
    },
    {
      id: 3,
      title: "مدة التسليم",
      content:
        "يتم تحديد مدة التسليم المتوقعة لكل خدمة في صفحة تفاصيل الخدمة. يلتزم البائع بتسليم الخدمة خلال المدة المحددة. في حال التأخر، يحق للمشتري إلغاء الطلب واسترداد المبلغ.",
    },
    {
      id: 4,
      title: "واجبات المشتري",
      content:
        "يلتزم المشتري بتزويد البائع بكافة المعلومات والمتطلبات اللازمة للبدء في تنفيذ الخدمة. يبدأ احتساب مدة التسليم من تاريخ تزويد البائع بكامل المتطلبات.",
    },
    {
      id: 5,
      title: "إثبات التسليم",
      content:
        "يُعتبر تغيير حالة الطلب إلى 'تم التسليم' وإرسال المخرجات النهائية عبر المنصة بمثابة إثبات للتسليم. يحق للمشتري الاعتراض خلال 3 أيام من تاريخ التسليم إذا لم تكن الخدمة مكتملة.",
    },
  ];

  return (
    <div className="min-h-screen bg-linear-to-b from-gray-50 to-white">
      <SEO 
        title={pagesSeoConfig.legal.shipping.title}
        description={pagesSeoConfig.legal.shipping.description}
        keywords={pagesSeoConfig.legal.shipping.keywords}
        canonicalUrl="/shipping-policy"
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
            <span className="text-gray-900 font-medium">سياسة الشحن والتوصيل</span>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-5xl mx-auto px-4 py-12">
        <div className="animate-fade-up">
          {/* Header */}
          <div className="text-center mb-12">
            <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              سياسة الشحن والتوصيل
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
          </div>
        </div>
      </div>
    </div>
  );
};

export default ShippingPolicy;
