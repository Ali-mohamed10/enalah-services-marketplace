import { memo } from "react";
import {
  HiOutlineBriefcase,
  HiOutlineLightBulb,
  HiOutlineUserGroup,
  HiOutlineAcademicCap,
} from "react-icons/hi2";

/**
 * AboutAudience — The Target Audience of Enalah Platform
 */
const AboutAudience = memo(() => {
  const segments = [
    {
      icon: HiOutlineBriefcase,
      color: "text-[#346888] bg-[#558baf]/10",
      title: "الشركات الصغيرة والمتوسطة",
      points: [
        "إسناد مهام السكرتارية التنفيذية والأرشفة الرقمية",
        "مسك الدفاتر والمحاسبة والإقرارات الضريبية",
        "تخفيض تكاليف التوظيف الإداري الثابت بنسبة تصل إلى 60%",
      ],
    },
    {
      icon: HiOutlineLightBulb,
      color: "text-amber-600 bg-amber-50",
      title: "رواد الأعمال والمشاريع الناشئة",
      points: [
        "إعداد دراسات الجدوى والخطط التشغيلية للمشاريع",
        "صياغة العقود التجارية والاتفاقيات النظامية",
        "إنجاز معاملات المنصات الحكومية (قوى، مدد، مقيم، سبل)",
      ],
    },
    {
      icon: HiOutlineUserGroup,
      color: "text-emerald-600 bg-emerald-50",
      title: "الجمعيات والقطاع غير الربحي",
      points: [
        "تطبيق معايير الحوكمة والامتثال للقطاع غير الربحي",
        "إعداد كراسات الشروط والمواصفات للمشاريع التنموية",
        "خدمات التسويق المجتمعي واستقطاب المانحين",
      ],
    },
    {
      icon: HiOutlineAcademicCap,
      color: "text-purple-600 bg-purple-50",
      title: "المستقلون والخبراء الإداريون",
      points: [
        "بيئة آمنة للعمل الحر بدون قلق من تأخر أو ضياع المستحقات",
        "بناء ملف تعريفي مهني يبرز المهارات وسجل الإنجاز",
        "الوصول لقاعدة واسعة من المنشآت والعملاء الباحثين عن خدماتهم",
      ],
    },
  ];

  return (
    <section className="py-14 sm:py-18 bg-white" aria-label="الفئات المستفيدة من خدمات إنالة">
      <div className="container max-w-5xl mx-auto px-4 sm:px-6">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs font-bold uppercase tracking-wider text-[#346888] bg-[#558baf]/10 px-3 py-1 rounded-full border border-[#558baf]/20 inline-block mb-3">
            لمن صُممت إنالة؟
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 leading-snug">
            شريكك الإداري الموثوق في كل مرحلة
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-2">
            سواء كنت صاحب منشأة تبحث عن مخرجات احترافية أو مستقلاً تقدم خبرتك المهنية، إنالة هي وجهتك.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {segments.map((seg, idx) => {
            const IconComp = seg.icon;
            return (
              <div
                key={idx}
                className="bg-slate-50 rounded-2xl p-6 sm:p-7 border border-slate-200/80 hover:border-[#558baf]/40 transition-colors flex flex-col"
              >
                <div className="flex items-center gap-3.5 mb-4">
                  <div className={`w-11 h-11 rounded-xl ${seg.color} flex items-center justify-center shrink-0`}>
                    <IconComp className="w-6 h-6" />
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900">
                    {seg.title}
                  </h3>
                </div>

                <ul className="space-y-2 text-xs sm:text-sm text-slate-600 leading-relaxed pr-2">
                  {seg.points.map((pt, pIdx) => (
                    <li key={pIdx} className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#558baf] mt-2 shrink-0" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
});

AboutAudience.displayName = "AboutAudience";

export default AboutAudience;
