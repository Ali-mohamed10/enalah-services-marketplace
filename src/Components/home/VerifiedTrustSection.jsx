import { memo } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import {
  HiOutlineShieldCheck,
  HiOutlineIdentification,
  HiOutlineBuildingOffice2,
  HiOutlineReceiptPercent,
  HiOutlineArrowLongLeft,
  HiOutlineCheckBadge,
} from "react-icons/hi2";

const VERIFICATION_PILLARS = [
  {
    id: "freelance-doc",
    badge: "إلزامي للأفراد",
    badgeColor: "bg-emerald-500/10 text-emerald-700 border-emerald-500/30",
    icon: <HiOutlineIdentification className="w-7 h-7 text-emerald-600" />,
    iconBg: "bg-emerald-50 border-emerald-200/80",
    title: "وثيقة العمل الحر الرسمية",
    subtitle: "صادرة من وزارة الموارد البشرية والتنمية الاجتماعية",
    description:
      "لا يُسمح لأي مستقل بتقديم خدماته إلا بعد التحقق من سريان وثيقة العمل الحر ومطابقتها لمهنته وتخصصه الدقيق.",
  },
  {
    id: "commercial-register",
    badge: "إلزامي للمنشآت",
    badgeColor: "bg-blue-500/10 text-blue-700 border-blue-500/30",
    icon: <HiOutlineBuildingOffice2 className="w-7 h-7 text-[#0e3359]" />,
    iconBg: "bg-blue-50 border-blue-200/80",
    title: "السجل التجاري المعتمد",
    subtitle: "موثق من المركز السعودي للأعمال ووزارة التجارة",
    description:
      "تخضع المكاتب الاستشارية والشركات للتحقق من السجل التجاري الساري لضمان التعامل المؤسسي المحوكم والآمن.",
  },
  {
    id: "tax-invoices",
    badge: "مطابقة للأنظمة",
    badgeColor: "bg-purple-500/10 text-purple-700 border-purple-500/30",
    icon: <HiOutlineReceiptPercent className="w-7 h-7 text-purple-600" />,
    iconBg: "bg-purple-50 border-purple-200/80",
    title: "فواتير نظامية معتمدة",
    subtitle: "متوافقة مع متطلبات الشركات والجمعيات الأهلية",
    description:
      "إصدار فواتير إلكترونية رسمية لكل معاملة لتمكين المنظمات والمؤسسات من إدراج مصروفاتها المالية بكل موثوقية.",
  },
];

/**
 * VerifiedTrustSection — Highlights strict Saudi compliance (Freelance License & Commercial Registration).
 * Builds unmatched buyer trust for companies and NGOs.
 * Performance-optimized: React.memo, pure CSS radial glows, zero heavy JS.
 */
const VerifiedTrustSection = memo(() => {
  const { user } = useAuth();

  return (
    <section
      id="verified-trust-section"
      dir="rtl"
      className="py-16 sm:py-20 lg:py-24 bg-gradient-to-b from-white via-slate-50/70 to-white border-t border-slate-100 relative overflow-hidden"
      aria-label="قسم الموثوقية والتحقق الإلزامي لمنصة إنالة"
    >
      <div className="container max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        {/* ── 1. Section Header ── */}
        <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-16">
          {/* Top Verification Pill */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-bold mb-4 shadow-2xs transition-transform duration-200 hover:scale-105">
            <HiOutlineCheckBadge className="w-4 h-4 text-emerald-600" aria-hidden="true" />
            <span>توثيق نظامي إلزامي 100% 🇸🇦</span>
          </div>

          {/* Heading */}
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-[#0e3359] leading-tight mb-3.5 tracking-tight">
            نخبة من المستقلين المعتمدين.. <br className="hidden sm:inline" />
            <span className="text-[#346888]">لا مكان للعشوائية في منصة إنالة</span>
          </h2>

          {/* Subtitle */}
          <p className="text-sm sm:text-base md:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed font-normal">
            حرصاً على جودة أعمالك وسلامة تعاملاتك الإدارية والمالية، نطبق معايير تحقق صارمة تضمن عدم تفعيل حساب أي خبير أو نشر أي خدمة إلا بعد فحص وثيقة العمل الحر الرسمية أو السجل التجاري المعتمد.
          </p>
        </div>

        {/* ── 2. The 4 Verification Pillars ── */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 mb-12 sm:mb-16">
          {VERIFICATION_PILLARS.map((pillar) => (
            <div
              key={pillar.id}
              className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs hover:shadow-xl hover:border-[#558baf]/40 hover:-translate-y-1.5 transition-all duration-300 flex flex-col justify-between relative group"
            >
              <div>
                {/* Header row: Icon & Type Badge */}
                <div className="flex items-center justify-between gap-2 mb-5">
                  <div
                    className={`w-12 h-12 rounded-xl flex items-center justify-center border ${pillar.iconBg} transition-transform duration-300 group-hover:scale-105 shadow-2xs`}
                  >
                    {pillar.icon}
                  </div>
                  <span
                    className={`text-[11px] font-bold px-2.5 py-1 rounded-full border ${pillar.badgeColor}`}
                  >
                    {pillar.badge}
                  </span>
                </div>

                {/* Title */}
                <h3 className="text-base sm:text-lg font-bold text-slate-900 mb-1.5 group-hover:text-[#0e3359] transition-colors leading-snug">
                  {pillar.title}
                </h3>

                {/* Subtitle */}
                <p className="text-xs sm:text-[13px] font-semibold text-slate-500 mb-3 leading-relaxed">
                  {pillar.subtitle}
                </p>

                {/* Description */}
                <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed font-normal">
                  {pillar.description}
                </p>
              </div>

              {/* Bottom Verified Tick */}
              <div className="mt-5 pt-3.5 border-t border-slate-100 flex items-center gap-1.5 text-[11px] font-bold text-emerald-700">
                <HiOutlineShieldCheck className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                <span>مفحوص ومعتمد رسمياً</span>
              </div>
            </div>
          ))}
        </div>

        {/* ── 3. Bottom Action & Guarantee Strip (High-Conversion Navy Card) ── */}
        <div className="bg-[#0e3359] rounded-3xl p-6 sm:p-8 lg:p-10 text-white shadow-xl flex flex-col lg:flex-row items-center justify-between gap-6 border border-white/10 relative overflow-hidden">
          {/* Subtle decorative radial background glows (pure CSS - zero GPU glitch) */}
          <div className="absolute top-0 right-0 w-72 h-72 bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.15),transparent_70%)] pointer-events-none" aria-hidden="true" />
          <div className="absolute bottom-0 left-0 w-72 h-72 bg-[radial-gradient(circle_at_bottom_left,rgba(52,104,136,0.3),transparent_70%)] pointer-events-none" aria-hidden="true" />

          {/* Left / Info side in RTL */}
          <div className="relative z-10 max-w-2xl text-center lg:text-right">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-xs font-bold mb-3 shadow-xs">
              <HiOutlineShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>أمان مالي ونظامي شامل للمنظمات والشركات</span>
            </div>
            <h3 className="text-xl sm:text-2xl lg:text-3xl font-bold text-white mb-2 tracking-tight leading-snug">
              كل ريال تدفعه مدعوم بفاتورة ومستقل مرخص وضمان كامل
            </h3>
            <p className="text-sm sm:text-base text-slate-200 leading-relaxed font-normal">
              سواء كنت شركة تبحث عن محاسب قانوني، أو جمعية تبحث عن استشاري حوكمة، جميع الخبراء مؤهلون نظامياً لتقديم خدماتهم بثقة تامة.
            </p>
          </div>

          {/* Right / Buttons side in RTL */}
          <div className="relative z-10 flex flex-col sm:flex-row items-center gap-3 w-full lg:w-auto shrink-0">
            <Link
              to="/category/all-services"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#558baf] hover:bg-[#437292] text-white font-bold text-xs sm:text-sm shadow-md transition-all duration-200 active:scale-95 text-center"
            >
              <span>استكشف الخبراء المعتمدين</span>
              <HiOutlineArrowLongLeft className="w-4 h-4" aria-hidden="true" />
            </Link>

            {user ? (
              <Link
                to="/service/create"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/25 text-white font-bold text-xs sm:text-sm transition-all duration-200 active:scale-95 text-center"
              >
                <span>أضف خدمة جديدة</span>
              </Link>
            ) : (
              <Link
                to="/auth/signup"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/25 text-white font-bold text-xs sm:text-sm transition-all duration-200 active:scale-95 text-center"
              >
                <span>انضم كخبير معتمد</span>
              </Link>
            )}
          </div>
        </div>

      </div>
    </section>
  );
});

VerifiedTrustSection.displayName = "VerifiedTrustSection";
export default VerifiedTrustSection;
