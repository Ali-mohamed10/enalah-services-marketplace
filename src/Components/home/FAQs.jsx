import { memo } from "react";
import { Link } from "react-router-dom";
import { FaArrowLeft, FaShieldHalved } from "react-icons/fa6";
import {
  HiOutlineQuestionMarkCircle,
  HiOutlineCreditCard,
  HiOutlineUserPlus,
  HiOutlineDocumentText,
  HiOutlineBanknotes,
  HiOutlineBuildingOffice2,
} from "react-icons/hi2";
import { useAuth } from "../../context/AuthContext";
import { HOME_FAQS_DATA } from "../../data/faqsData";

const FAQ_ICONS = {
  question: <HiOutlineQuestionMarkCircle className="w-6 h-6 text-[#346888]" />,
  payment: <HiOutlineCreditCard className="w-6 h-6 text-[#346888]" />,
  user: <HiOutlineUserPlus className="w-6 h-6 text-[#346888]" />,
  invoice: <HiOutlineDocumentText className="w-6 h-6 text-[#346888]" />,
  bank: <HiOutlineBanknotes className="w-6 h-6 text-[#346888]" />,
  building: <HiOutlineBuildingOffice2 className="w-6 h-6 text-[#346888]" />,
};

/** Visible FAQs — single source with `HOME_FAQS_DATA` (used for FAQPage schema). */
export const HOME_FAQS = HOME_FAQS_DATA.map((faq) => ({
  ...faq,
  icon: FAQ_ICONS[faq.iconType] || FAQ_ICONS.question,
}));

/**
 * FAQs Section & Final CTA Banner
 * Redesigned to match Figma Design:
 * - 2x2 Grid FAQ Cards with dedicated icon circles
 * - Full-width Dark Navy Final CTA Banner with Dual Action Buttons
 * Performance-optimized with React.memo and pure CSS transitions.
 */
const FAQs = memo(() => {
  const { user } = useAuth();

  return (
    <section
      id="faqs-section"
      dir="rtl"
      className="py-16 sm:py-20 lg:py-24 bg-white border-t border-slate-100 relative overflow-hidden"
      aria-label="الأسئلة الشائعة"
    >
      <div className="container max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* ── 1. FAQs Header ── */}
        <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-14">
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-[#0e3359] leading-tight tracking-tight">
            الأسئلة الشائعة
          </h2>
        </div>

        {/* ── 2. FAQs 2x2 Grid ── */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6 mb-16 sm:mb-20">
          {HOME_FAQS.map((faq, index) => (
            <div
              key={faq.id}
              className="bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-7 shadow-xs hover:shadow-lg hover:border-[#558baf]/40 hover:-translate-y-1 transition-all duration-300 flex items-start gap-4 sm:gap-5"
              style={{
                animation: `fadeUp 0.4s ease-out ${index * 0.08}s both`,
              }}
            >
              {/* Icon Container */}
              <div className="w-11 h-11 rounded-2xl bg-[#558baf]/10 flex items-center justify-center shrink-0 mt-0.5">
                {faq.icon}
              </div>

              {/* Text */}
              <div className="min-w-0">
                <h3 className="font-bold text-slate-900 text-sm sm:text-base mb-2 leading-snug">
                  {faq.question}
                </h3>
                <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed">
                  {faq.answer}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* ── View All FAQs Link ── */}
        <div className="text-center -mt-8 sm:-mt-10 mb-14 sm:mb-16">
          <Link
            to="/faqs"
            className="group inline-flex items-center gap-2.5 px-6 py-3 rounded-full bg-[#558baf]/10 hover:bg-[#558baf]/20 border border-[#558baf]/30 text-[#346888] hover:text-[#0e3359] text-xs sm:text-sm font-bold transition-all duration-200 shadow-xs hover:shadow-md active:scale-95"
            aria-label="الانتقال إلى صفحة الأسئلة الشائعة الكاملة"
          >
            <span>عرض كافة الأسئلة الشائعة وإجاباتها (18 سؤالاً)</span>
            <FaArrowLeft className="w-3.5 h-3.5 transition-transform duration-200 group-hover:-translate-x-1" />
          </Link>
        </div>

        {/* ── 3. Final Bottom CTA Banner (Matching Figma) ── */}
        <div className="bg-[#0e3359] text-white rounded-3xl p-7 sm:p-10 lg:p-12 text-center relative overflow-hidden shadow-xl border border-white/10">
          {/* Decorative ambient background glows (pure CSS radial gradients - zero GPU glitch) */}
          <div className="absolute top-0 right-0 w-72 h-72 bg-[radial-gradient(circle_at_top_right,rgba(245,158,11,0.12),transparent_70%)] pointer-events-none" aria-hidden="true" />
          <div className="absolute bottom-0 left-0 w-72 h-72 bg-[radial-gradient(circle_at_bottom_left,rgba(52,104,136,0.25),transparent_70%)] pointer-events-none" aria-hidden="true" />

          <div className="relative z-10 max-w-2xl mx-auto">
            {/* Main Heading */}
            <h3 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-white mb-3.5 tracking-tight leading-snug">
              جاهز لتطوير أعمالك أو تقديم خبراتك المهنية؟
            </h3>

            {/* Subtitle */}
            <p className="text-sm sm:text-base md:text-lg text-slate-200 mb-7 max-w-xl mx-auto leading-relaxed font-normal">
              انضم اليوم إلى أكبر سوق رقمي للخدمات الإدارية والمهنية في المملكة العربية السعودية.
            </p>

            {/* Dual Action Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-3.5">
              {/* Primary CTA (Browse Services) */}
              <Link
                to="/category/all-services"
                className="w-full sm:w-auto px-7 sm:px-9 py-3 sm:py-3.5 rounded-full bg-white hover:bg-slate-100 text-[#0e3359] font-bold text-xs sm:text-sm shadow-md hover:shadow-lg transition-all duration-200 cursor-pointer active:scale-95 inline-flex items-center justify-center gap-2 group"
                aria-label="ابدأ تصفح الخدمات الآن"
              >
                <span>ابدأ تصفح الخدمات الآن</span>
                <FaArrowLeft className="w-3 h-3 text-[#0e3359] transition-transform duration-200 group-hover:-translate-x-1" aria-hidden="true" />
              </Link>

              {/* Secondary CTA (Join as Provider) */}
              <Link
                to={user ? "/service/create" : "/auth/signup"}
                className="w-full sm:w-auto px-7 sm:px-9 py-3 sm:py-3.5 rounded-full bg-transparent border-2 border-white/40 hover:border-white text-white font-bold text-xs sm:text-sm transition-all duration-200 cursor-pointer active:scale-95 inline-flex items-center justify-center gap-2 group"
                aria-label="انضم كمقدم خدمة معتمد"
              >
                <span>انضم كمقدم خدمة معتمد</span>
                <FaShieldHalved className="w-3 h-3 text-white/90" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>

      </div>
    </section>
  );
});

FAQs.displayName = "FAQs";
export default FAQs;
