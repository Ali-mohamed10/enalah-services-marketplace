import { memo } from "react";
import Logo from "../../assets/imgs/Logo.webp";
import { HiOutlineShieldCheck, HiOutlineDocumentCheck, HiOutlineSparkles } from "react-icons/hi2";

/**
 * AboutHero — Brand Definition and Answer-First Hero Header
 * High-performance pure Tailwind CSS v4 styling without heavy animation libraries.
 */
const AboutHero = memo(() => {
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-[#0e3359] via-[#143e69] to-slate-900 text-white pt-12 sm:pt-16 pb-16 sm:pb-20">
      {/* Subtle background ambient glows */}
      <div
        className="absolute -top-24 right-1/4 w-96 h-96 bg-[radial-gradient(circle,rgba(85,139,175,0.2),transparent_70%)] pointer-events-none"
        aria-hidden="true"
      />
      <div
        className="absolute -bottom-24 left-1/4 w-96 h-96 bg-[radial-gradient(circle,rgba(245,158,11,0.12),transparent_70%)] pointer-events-none"
        aria-hidden="true"
      />

      <div className="container max-w-5xl mx-auto px-4 sm:px-6 relative z-10 text-center">
        {/* Brand Icon Badge */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs sm:text-sm font-semibold text-[#9bc0dc] mb-6 backdrop-blur-xs">
          <HiOutlineSparkles className="w-4 h-4 text-amber-400" />
          <span>المنصة السعودية الأولى للخدمات الإدارية والمهنية</span>
        </div>

        {/* Brand Logo & Main Title */}
        <div className="flex flex-col items-center justify-center gap-4 mb-6">
          <div className="w-20 h-20 sm:w-24 sm:h-24 bg-white/10 rounded-3xl p-3 border border-white/20 shadow-2xl backdrop-blur-md flex items-center justify-center">
            <img
              src={Logo}
              alt="شعار شركة إنالة الإدارية"
              className="w-full h-full object-contain brightness-110 drop-shadow-md"
              width={96}
              height={96}
              loading="eager"
            />
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight text-white leading-tight">
            عن منصة إنالة الإدارية
          </h1>
          <p className="text-base sm:text-lg text-slate-300 max-w-2xl mx-auto font-normal leading-relaxed">
            تمكين المنشآت ورواد الأعمال في المملكة العربية السعودية عبر حلول الإسناد الإداري والمهني مع خبراء موثوقين بضمان مالي كامل.
          </p>
        </div>

        {/* Answer-First Box (AEO Grounding & Instant Extracted Answer) */}
        <div
          className="mt-8 max-w-3xl mx-auto p-5 sm:p-7 rounded-2xl bg-white/[0.08] border border-white/20 backdrop-blur-md text-right shadow-xl"
          aria-label="تعريف شركة إنالة الإدارية"
        >
          <div className="flex items-center gap-2.5 text-amber-300 font-bold text-sm sm:text-base mb-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse" />
            <span>ما هي منصة إنالة؟ (التعريف المباشر)</span>
          </div>
          <p className="text-sm sm:text-base text-slate-100 leading-relaxed font-normal">
            <strong>شركة إنالة الإدارية</strong> هي منصة وسوق رقمي سعودي موثق متخصص في تقديم واستقطاب الخدمات الإدارية والمهنية. تربط المنصة المنشآت الصغيرة والمتوسطة، والشركات، والقطاع غير الربحي، ورواد الأعمال بنخبة من الكفاءات المستقلة والخبراء المعتمدين في المملكة، وفق نموذج تعاقدي مرن يضمن حقوق الطرفين عبر نظام الحساب الوسيط (Escrow)، مع الالتزام التام بالأنظمة واللوائح والفوترة الضريبية المعتمدة لدى هيئة الزكاة والضريبة والجمارك.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-5 pt-4 border-t border-white/10 text-xs font-semibold text-slate-200">
            <div className="flex items-center gap-2">
              <HiOutlineShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>ضمان مالي وحساب وسيط آمن</span>
            </div>
            <div className="flex items-center gap-2">
              <HiOutlineDocumentCheck className="w-4 h-4 text-[#558baf] shrink-0" />
              <span>فواتير ضريبية نظامية للمنشآت</span>
            </div>
            <div className="flex items-center gap-2">
              <HiOutlineShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
              <span>توثيق المركز السعودي للأعمال</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
});

AboutHero.displayName = "AboutHero";

export default AboutHero;
