import { memo } from "react";
import { Link } from "react-router-dom";
import { FaArrowLeft, FaCheck } from "react-icons/fa6";
import { useAuth } from "../../context/AuthContext";

const BUYER_FEATURES = [
  {
    title: "📄 فواتير ضريبية نظامية:",
    description: "احصل على فواتير إلكترونية معتمدة لتقاريرك المالية.",
  },
  {
    title: "⚡ خيارات دفع مرنة:",
    description: "سداد فوري بالبطاقات البنكية أو خيارات دفع آجل للجمعيات.",
  },
  {
    title: "🛡️ ضمان مالي كامل:",
    description: "لا تدفع حتى تعتمد استلام المخرجات بجودة مطابقة.",
  },
  {
    title: "🪪 كفاءات مهنية معتمدة:",
    description: "نخبة من حاملي الشهادات المهنية (SOCPA, HRCI).",
  },
];

const SELLER_FEATURES = [
  {
    title: "💰 عمولة عادلة وشفافة 10% فقط:",
    description: "احتفظ بـ 90% من قيمة مبيعاتك دون أي رسوم خفية.",
  },
  {
    title: "🏢 وصول مباشر لعملاء موثوقين:",
    description: "طلبات مستمرة من شركات وجمعيات تبحث عن خدماتك.",
  },
  {
    title: "💳 سحب أرباح فوري ومضمون:",
    description: "حول مستحقاتك لمحفظتك وحسابك البنكي بكل موثوقية.",
  },
  {
    title: "📈 لوحة تحكم متكاملة:",
    description: "تتبع الطلبات، المحادثات، والإيرادات من شاشة واحدة.",
  },
];

/**
 * CallToActionFooter — Dual Value Proposition (Buyers & Sellers)
 * Redesigned to match Figma Design:
 * - Top business environment pill
 * - Buyer Solutions Card (White/Light)
 * - Seller Solutions Card (Deep Navy with Amber Highlights)
 * Performance-optimized with React.memo and CSS transitions.
 */
const CallToActionFooter = memo(() => {
  const { user } = useAuth();

  return (
    <section
      id="solutions-section"
      dir="rtl"
      className="py-16 sm:py-20 lg:py-24 bg-white border-t border-slate-100 relative overflow-hidden"
      aria-label="حلول مخصصة لتمكين منشأتك وفتح آفاق جديدة لخبراتك"
    >
      <div className="container max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* ── 1. Section Header ── */}
        <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-16">
          {/* Top Pill Tag */}
          <div className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full badge-steel-blue-light font-semibold text-xs sm:text-sm mb-4 transition-transform duration-200 hover:scale-105">
            <span role="img" aria-label="حقيبة">💼</span>
            <span>بيئة أعمال متكاملة</span>
          </div>

          {/* Heading (H2) */}
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-[#0e3359] leading-tight mb-3.5 tracking-tight">
            حلول مخصصة لتمكين منشأتك وفتح <br className="hidden sm:inline" />
            آفاق جديدة لخبراتك
          </h2>

          {/* Subtitle */}
          <p className="text-sm sm:text-base md:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed font-normal">
            سواء كنت جهة تبحث عن إنجاز مهامك الإدارية أو خبيراً يسعى لزيادة دخله، إنالة هي شريكك الرقمي.
          </p>
        </div>

        {/* ── 2. Dual Persona Grid (2 Big Cards) ── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 items-stretch">
          
          {/* ──── Right Card: لأصحاب الأعمال والمنظمات (Light Card) ──── */}
          <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-md hover:shadow-xl hover:border-[#558baf]/40 hover:-translate-y-1.5 transition-all duration-300 flex flex-col justify-between relative group">
            <div>
              {/* Top Persona Tag */}
              <div className="flex justify-start mb-5">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100/90 text-slate-700 text-[11px] sm:text-xs font-bold shadow-xs">
                  <span role="img" aria-label="مبنى">🏛️</span>
                  <span>لأصحاب الأعمال والمنظمات</span>
                </div>
              </div>

              {/* Card Title */}
              <h3 className="text-xl sm:text-2xl font-bold text-[#0e3359] mb-6 leading-snug tracking-tight">
                وظف كفاءات متخصصة بمرونة وسرعة
              </h3>

              {/* Feature Rows using map */}
              <div className="space-y-4 mb-7">
                {BUYER_FEATURES.map((item, idx) => (
                  <div key={idx} className="flex items-start gap-3">
                    <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center text-xs shrink-0 mt-0.5 shadow-xs">
                      <FaCheck className="w-2.5 h-2.5" />
                    </div>
                    <div>
                      <span className="font-bold text-slate-900 text-sm sm:text-base">
                        {item.title}
                      </span>
                      <p className="text-[13px] sm:text-sm text-slate-500 mt-0.5 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Bottom CTA Button */}
            <div className="pt-2">
              <Link
                to="/category/all-services"
                className="w-full py-3.5 rounded-2xl bg-[#285570] hover:bg-[#1f4358] text-white font-bold text-xs sm:text-sm shadow-md hover:shadow-lg transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer active:scale-95 group/btn"
                aria-label="ابحث عن خبير لمشروعك الآن"
              >
                <span>ابحث عن خبير لمشروعك الآن</span>
                <FaArrowLeft className="w-3.5 h-3.5 transition-transform duration-200 group-hover/btn:-translate-x-1" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* ──── Left Card: للمستقلين والمستشارين (Dark Navy Card) ──── */}
          <div className="bg-[#0e3359] rounded-3xl p-6 sm:p-8 text-white shadow-xl hover:shadow-[#0e3359]/30 hover:-translate-y-1.5 transition-all duration-300 flex flex-col justify-between relative overflow-hidden group border border-white/10">
            {/* Subtle glow in dark card (pure CSS radial gradients - zero GPU glitch) */}
            <div className="absolute top-0 right-0 w-56 h-56 bg-[radial-gradient(circle_at_top_right,rgba(245,158,11,0.12),transparent_70%)] pointer-events-none" aria-hidden="true" />
            <div className="absolute bottom-0 left-0 w-56 h-56 bg-[radial-gradient(circle_at_bottom_left,rgba(52,104,136,0.25),transparent_70%)] pointer-events-none" aria-hidden="true" />

            <div className="relative z-10">
              {/* Top Persona Tag */}
              <div className="flex justify-start mb-5">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[11px] sm:text-xs font-bold shadow-xs">
                  <span role="img" aria-label="حقيبة">💼</span>
                  <span>للمستقلين والمستشارين</span>
                </div>
              </div>

              {/* Card Title */}
              <h3 className="text-xl sm:text-2xl font-bold text-white mb-6 leading-snug tracking-tight">
                انضم كشريك نجاح وابدأ بتقديم خدماتك
              </h3>

              {/* Feature Rows using map */}
              <div className="space-y-4 mb-7">
                {SELLER_FEATURES.map((item, idx) => (
                  <div key={idx} className="flex items-start gap-3">
                    <div className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-400 border border-amber-400/30 flex items-center justify-center text-xs shrink-0 mt-0.5 shadow-xs">
                      <FaCheck className="w-2.5 h-2.5" />
                    </div>
                    <div>
                      <span className="font-bold text-white text-sm sm:text-base">
                        {item.title}
                      </span>
                      <p className="text-[13px] sm:text-sm text-slate-300 mt-0.5 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Bottom CTA Button */}
            <div className="pt-2 relative z-10">
              <Link
                to={user ? "/service/create" : "/auth/signup"}
                className="w-full py-3.5 rounded-2xl bg-white hover:bg-slate-100 text-[#0e3359] font-bold text-xs sm:text-sm shadow-md hover:shadow-xl transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer active:scale-95 group/btn"
                aria-label="سجل كمقدم خدمة مجاناً"
              >
                <span>سجل كمقدم خدمة مجاناً</span>
                <FaArrowLeft className="w-3.5 h-3.5 text-[#0e3359] transition-transform duration-200 group-hover/btn:-translate-x-1" aria-hidden="true" />
              </Link>
            </div>
          </div>

        </div>

      </div>
    </section>
  );
});

CallToActionFooter.displayName = "CallToActionFooter";
export default CallToActionFooter;
