import { memo } from "react";
import { Link } from "react-router-dom";
import { HiOutlineArrowLeft, HiOutlineShoppingBag, HiOutlineUserPlus } from "react-icons/hi2";

/**
 * AboutCTA — Conversion & Next Step Banner
 */
const AboutCTA = memo(() => {
  return (
    <section className="py-14 sm:py-16 bg-gradient-to-br from-[#0e3359] via-[#174673] to-slate-900 text-white relative overflow-hidden" aria-label="دعوة لاتخاذ إجراء">
      {/* Decorative background glow */}
      <div
        className="absolute top-0 right-0 w-80 h-80 bg-[radial-gradient(circle,rgba(85,139,175,0.25),transparent_70%)] pointer-events-none"
        aria-hidden="true"
      />

      <div className="container max-w-4xl mx-auto px-4 sm:px-6 relative z-10 text-center">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-black mb-4 leading-tight">
          جاهز لبدء تجربة إدارية موثوقة مع إنالة؟
        </h2>
        <p className="text-xs sm:text-sm md:text-base text-slate-200 max-w-xl mx-auto mb-8 leading-relaxed font-normal">
          سواء كنت تبحث عن إنجاز خدمة محددة لمنشأتك أو ترغب في تقديم خبراتك المهنية كشريك نجاح، خطواتك تبدأ من هنا.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
          <Link
            to="/category/all-services"
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white hover:bg-slate-100 text-[#0e3359] text-xs sm:text-sm font-bold shadow-lg transition-all active:scale-95"
          >
            <HiOutlineShoppingBag className="w-4 h-4 text-[#346888]" />
            <span>تصفح سوق الخدمات الآن</span>
            <HiOutlineArrowLeft className="w-3.5 h-3.5" />
          </Link>

          <Link
            to="/auth/signup"
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 text-white text-xs sm:text-sm font-bold backdrop-blur-xs transition-all active:scale-95"
          >
            <HiOutlineUserPlus className="w-4 h-4 text-amber-400" />
            <span>انضم إلينا كمستقل معتمد</span>
          </Link>
        </div>

        <div className="mt-8 pt-6 border-t border-white/10 flex flex-wrap items-center justify-center gap-6 text-xs text-slate-300">
          <span>هل لديك استفسار خاص؟</span>
          <Link
            to="/contact"
            className="font-bold text-amber-300 hover:text-amber-200 underline underline-offset-4 transition-colors"
          >
            تواصل مباشرة مع فريق إدارة إنالة ←
          </Link>
        </div>
      </div>
    </section>
  );
});

AboutCTA.displayName = "AboutCTA";

export default AboutCTA;
