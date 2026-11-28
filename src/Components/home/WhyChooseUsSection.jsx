import { memo } from "react";
import { FaLock, FaCheck } from "react-icons/fa6";
import { 
  HiOutlineShieldCheck, 
  HiOutlineChatBubbleLeftRight, 
  HiOutlineCheckCircle,
  HiOutlineScale
} from "react-icons/hi2";

const STEPS = [
  {
    stepNumber: "01",
    icon: <HiOutlineShieldCheck className="w-6 h-6 text-[#0e3359]" />,
    title: "اختر الخدمة وادفع بأمان",
    description:
      "تصفح الخدمات واختر ما يناسبك، ثم ادفع عبر بوابات الدفع المعتمدة (مدى، فيزا، ماستركارد، أو دفع آجل). يبقى المبلغ محفوظاً في أمانة المنصة بالكامل.",
    badge: "أموالك في أمان 100%",
  },
  {
    stepNumber: "02",
    icon: <HiOutlineChatBubbleLeftRight className="w-6 h-6 text-[#0e3359]" />,
    title: "تواصل وتابع التنفيذ فورياً",
    description:
      "تواصل مباشرة مع المستقل عبر الشات الداخلي الموثق، شارك الملفات والمتطلبات، وتابع مراحل الإنجاز خطوة بخطوة مع إشعارات لحظية.",
    badge: "شات مشفر ومحمي",
  },
  {
    stepNumber: "03",
    icon: <HiOutlineCheckCircle className="w-6 h-6 text-[#0e3359]" />,
    title: "استلم العمل واعتمد السداد",
    description:
      "راجع المخرجات وتأكد من مطابقتها لجودتك المطلوبة، اطلب تعديلات بكل مرونة، ولا يتم تحويل المبلغ للمستقل إلا بعد موافقتك واعتمادك التام.",
    badge: "اعتماد السداد بيدك فقط",
  },
];

/**
 * WhyChooseUsSection — High-Conversion Guarantee & 3-Step Flow
 * Matching Figma Design exactly:
 * - Top Emerald Security Pill
 * - 3 Staggered / Stepped Process Cards with Step Badges
 * - Bottom Dark Navy Guarantee Banner with Golden Scales of Justice
 * Performance-optimized with React.memo & pure CSS animations.
 */
const WhyChooseUsSection = memo(() => {
  return (
    <section
      id="how-it-works"
      dir="rtl"
      className="py-16 sm:py-20 lg:py-24 bg-slate-50/60 border-t border-slate-100 relative overflow-hidden"
      aria-label="كيف تضمن منصة إنالة حقوقك في 3 خطوات بسيطة؟"
    >
      <div className="container max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* ── 1. Section Header ── */}
        <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-16">
          {/* Top Security Pill Badge */}
          <div className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full badge-steel-blue-light font-semibold text-xs sm:text-sm mb-4 transition-transform duration-200 hover:scale-105">
            <FaLock className="w-3 h-3 text-[#558baf]" aria-hidden="true" />
            <span>أمان مالي وضمان كامل</span>
          </div>

          {/* Heading (H2) */}
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-[#0e3359] leading-tight mb-3.5 tracking-tight">
            كيف تضمن منصة إنالة حقوقك في 3 خطوات بسيطة؟
          </h2>

          {/* Subtitle */}
          <p className="text-sm sm:text-base md:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
            نظام دفع آمن وضمان مالي محكم يحمي أموالك حتى تستلم عملك كاملاً ومطابقاً للشروط.
          </p>
        </div>

        {/* ── 2. The 3 Steps Cards ── */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8 items-stretch mb-12 sm:mb-16">
          {STEPS.map((step, index) => (
            <div
              key={step.stepNumber}
              className="bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-8 shadow-xs hover:shadow-xl hover:border-[#558baf]/40 hover:-translate-y-1.5 transition-all duration-300 flex flex-col justify-between relative group"
              style={{
                animation: `fadeUp 0.4s ease-out ${index * 0.1}s both`,
              }}
            >
              <div>
                {/* Header Row: Step Number & Icon */}
                <div className="flex items-center justify-between mb-6">
                  {/* Step Number Circle */}
                  <div className="w-10 h-10 rounded-full bg-[#0e3359] text-white flex items-center justify-center font-bold text-sm shadow-sm group-hover:bg-[#346888] transition-colors">
                    {step.stepNumber}
                  </div>

                  {/* Step Icon in soft background circle */}
                  <div className="w-11 h-11 rounded-full bg-slate-100/90 flex items-center justify-center group-hover:scale-110 transition-transform">
                    {step.icon}
                  </div>
                </div>

                {/* Step Title */}
                <h3 className="text-lg sm:text-xl font-bold text-slate-900 mb-3 group-hover:text-[#0e3359] transition-colors">
                  {step.title}
                </h3>

                {/* Step Description */}
                <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed mb-6 font-normal">
                  {step.description}
                </p>
              </div>

              {/* Bottom Feature Badge */}
              <div className="pt-2">
                <div className="w-full py-2.5 px-4 rounded-xl bg-[#558baf]/10 border border-[#558baf]/30 text-[#346888] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors group-hover:bg-[#558baf]/20">
                  <FaCheck className="w-3 h-3 text-[#558baf]" aria-hidden="true" />
                  <span>{step.badge}</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* ── 3. Bottom Full-Width Guarantee Banner ── */}
        <div className="bg-[#0e3359] rounded-2xl p-6 sm:p-8 text-white shadow-xl flex flex-col md:flex-row items-center justify-between gap-6 border border-white/10 relative overflow-hidden">
          {/* Subtle decorative background glow (pure CSS radial gradients - zero GPU glitch) */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-[radial-gradient(circle_at_top_right,rgba(245,158,11,0.12),transparent_70%)] pointer-events-none" aria-hidden="true" />
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-[radial-gradient(circle_at_bottom_left,rgba(52,104,136,0.25),transparent_70%)] pointer-events-none" aria-hidden="true" />

          {/* Right Section (Icon & Title in RTL) */}
          <div className="flex items-center gap-4 shrink-0 w-full md:w-auto justify-start relative z-10">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center text-2xl shrink-0 shadow-inner border border-amber-400/20">
              <HiOutlineScale className="w-7 h-7 text-amber-400" aria-hidden="true" />
            </div>
            <h3 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
              ضمان الحماية
            </h3>
          </div>

          {/* Left Section (Detailed Guarantee Text in RTL) */}
          <div className="text-base sm:text-lg text-slate-200 leading-relaxed md:text-right text-center md:border-r md:border-white/15 md:pr-6">
            <strong className="text-amber-400 font-bold ml-1">
              حماية المشتري وحل النزاعات:
            </strong>
            <span>
              في حال حدوث أي خلاف، يتدخل فريق التحكيم والدعم الإداري لمراجعة سجلات الخدمة وضمان استرجاع حقوقك كاملة فوراً.
            </span>
          </div>
        </div>

      </div>
    </section>
  );
});

WhyChooseUsSection.displayName = "WhyChooseUsSection";
export default WhyChooseUsSection;
