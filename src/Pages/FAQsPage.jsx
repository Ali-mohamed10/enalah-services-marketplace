import { memo, useMemo } from "react";
import { Link } from "react-router-dom";
import { HiHome, HiChevronRight, HiOutlineChatBubbleLeftRight, HiOutlineDocumentText } from "react-icons/hi2";
import SEO from "../Components/SEO/SEO";
import { FAQSection } from "../Components/Common/QA";
import { PLATFORM_QA_DATA, FAQ_TOPIC_TABS } from "../data/platformQnA";
import { generateFAQSchema, generateBreadcrumbSchema } from "../data/seoConfig";

/**
 * FAQsPage — Dedicated Platform Q&A and Help Center.
 * 
 * Accessible at `/faqs`.
 * Features:
 * - Direct, factual answers to all buyer, seller, enterprise, and policy questions.
 * - Authoritative FAQPage and BreadcrumbList structured data strictly matching page content.
 * - Instant client-side search and topic filtering.
 * - Performance-optimized with React.memo and pure CSS.
 */
const FAQsPage = memo(() => {
  const breadcrumbs = useMemo(
    () => [
      { name: "الرئيسية", url: "/" },
      { name: "الأسئلة الشائعة", url: "/faqs" },
    ],
    [],
  );

  const structuredData = useMemo(() => {
    return [
      generateBreadcrumbSchema(breadcrumbs),
      generateFAQSchema(PLATFORM_QA_DATA),
    ].filter(Boolean);
  }, [breadcrumbs]);

  return (
    <div className="min-h-screen bg-slate-50/50 pb-20" dir="rtl">
      <SEO
        title="الأسئلة الشائعة ومركز الإجابات | منصة إنالة"
        description="دليل إجابات منصة إنالة: آليات الضمان المالي (Escrow)، سحب الأرباح لحسابات الآيبان السعودية، عمولة 10%، الفواتير الضريبية ZATCA، والدفع الآجل للمنظمات."
        keywords="الأسئلة الشائعة إنالة, ضمان الأموال, سحب الأرباح, عمولة إنالة, فواتير ضريبية, الدفع الآجل للجمعيات, شروط إنالة"
        canonicalUrl="/faqs"
        structuredData={structuredData}
      />

      {/* ── 1. Breadcrumb Bar ── */}
      <div className="bg-white border-b border-slate-200/80">
        <div className="container max-w-6xl mx-auto px-4 sm:px-6 py-3">
          <nav className="flex items-center gap-2 text-xs text-slate-500 font-medium" aria-label="مسار التنقل">
            <Link to="/" className="flex items-center gap-1 hover:text-[#0e3359] transition-colors">
              <HiHome className="w-3.5 h-3.5" aria-hidden="true" />
              <span>الرئيسية</span>
            </Link>
            <HiChevronRight className="w-3 h-3 text-slate-400 rotate-180" aria-hidden="true" />
            <span className="text-slate-900 font-bold" aria-current="page">
              الأسئلة الشائعة
            </span>
          </nav>
        </div>
      </div>

      {/* ── 2. Hero Section ── */}
      <header className="bg-[#0e3359] text-white py-12 sm:py-16 px-4 relative overflow-hidden">
        {/* Subtle radial ambient background */}
        <div
          className="absolute top-0 right-1/4 w-80 h-80 bg-[radial-gradient(circle,rgba(85,139,175,0.2),transparent_70%)] pointer-events-none"
          aria-hidden="true"
        />
        <div className="container max-w-4xl mx-auto text-center relative z-10">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-xs text-slate-200 border border-white/15 mb-4">
            <span>مركز الإجابات المعتمد</span>
          </span>
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-black tracking-tight mb-4 leading-snug">
            الأسئلة الشائعة ومركز المساعدة
          </h1>
          <p className="text-xs sm:text-sm md:text-base text-slate-200 max-w-2xl mx-auto leading-relaxed font-normal">
            إجابات مباشرة وموثقة حول آليات الضمان المالي، الدفع الإلكتروني، سحب الأرباح، وحلول الشركات والجمعيات في منصة إنالة.
          </p>
        </div>
      </header>

      {/* ── 3. Main Q&A Section with Search & Tabs ── */}
      <main className="container max-w-5xl mx-auto px-4 sm:px-6 -mt-6 relative z-20">
        <div className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-8 md:p-10 shadow-xs">
          <FAQSection
            questions={PLATFORM_QA_DATA}
            categories={FAQ_TOPIC_TABS}
            title=""
            subtitle=""
            allowSearch={true}
            showCategories={true}
            defaultCategory="all"
            containerClass="w-full"
          />
        </div>

        {/* ── 4. Bottom Support Callout ── */}
        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-2xs flex items-start gap-4">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#0e3359] flex items-center justify-center shrink-0">
              <HiOutlineChatBubbleLeftRight className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 mb-1">
                لم تجد إجابة لسؤالك؟
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed mb-3">
                فريق خدمة العملاء جاهز للرد على جميع استفساراتك ومساعدتك في أي معاملة.
              </p>
              <Link
                to="/contact"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#346888] hover:text-[#0e3359] hover:underline"
              >
                <span>تواصل مع الدعم الفني</span>
                <span aria-hidden="true">←</span>
              </Link>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-2xs flex items-start gap-4">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-800 flex items-center justify-center shrink-0">
              <HiOutlineDocumentText className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 mb-1">
                سياسات وضوابط المنصة الرسمية
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed mb-3">
                اطلع على الشروط والأحكام وسياسات الاسترجاع والنزاعات والخصوصية المعتمدة.
              </p>
              <Link
                to="/terms"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#346888] hover:text-[#0e3359] hover:underline"
              >
                <span>الاطلاع على السياسات والشروط</span>
                <span aria-hidden="true">←</span>
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
});

FAQsPage.displayName = "FAQsPage";
export default FAQsPage;
