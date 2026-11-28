import { memo } from "react";
import { FaStar, FaUser, FaQuoteRight } from "react-icons/fa6";
import avatar1 from "../../assets/imgs/testimonials/avatar1.jpg";
import avatar3 from "../../assets/imgs/testimonials/avatar3.jpg";

const TESTIMONIALS = [
  {
    id: 1,
    rating: 5,
    quote:
      "تعاملنا مع محاسب قانوني عبر إنالة لإعداد القوائم السنوية، دقة واحترافية عالية وضمان مالي وفر علينا الكثير.",
    author: {
      name: "أ. محمد العتيبي",
      role: "المدير المالي لشركة ريادية",
      avatar: avatar1,
    },
  },
  {
    id: 2,
    rating: 5,
    quote:
      "الاعتماد على إنالة في حوكمة جمعيتنا كان قراراً استثنائياً، سرعة في الإنجاز وتوافق تام مع متطلبات المركز الوطني.",
    author: {
      name: "د. عبد الله السبيعي",
      role: "رئيس مجلس إدارة جمعية أهلية",
    },
  },
  {
    id: 3,
    rating: 5,
    quote:
      "كمستقلة، وفرت لي إنالة بيئة آمنة وتعاملاً محترماً مع عملاء جادين.",
    author: {
      name: "م. سارة المهيدب",
      role: "مستشارة نظم إدارية وتطوير مؤسسي",
      avatar: avatar3,
    },
  },
  {
    id: 4,
    rating: 5,
    quote:
      "وظفنا خبير موارد بشرية لإعداد اللوائح والهياكل التنظيمية عبر المنصة، تم تسليم العمل قبل الموعد وبأعلى معايير الحوكمة.",
    author: {
      name: "أ. خالد القحطاني",
      role: "مدير الموارد البشرية - مجموعة تجارية",
    },
  },
  {
    id: 5,
    rating: 5,
    quote:
      "منصة إنالة أعادت تعريف العمل الحر المتخصص بالمملكة، كل المشاريع التي نفذتها كانت محوكمة ومحمية مالياً بالكامل.",
    author: {
      name: "م. فيصل الغامدي",
      role: "مستشار تقني وإدارة مشاريع PMO",
    },
  },
  {
    id: 6,
    rating: 5,
    quote:
      "تجربة سريعة ومضمونة في تفعيل منصة قوى والتأمينات الاجتماعية، سهولة في الدفع ودعم فني متجاوب على مدار الساعة.",
    author: {
      name: "أ. ريم الشمري",
      role: "مؤسسة متجر إلكتروني",
    },
  },
];

/**
 * TwitterTestimonials — Infinite Horizontal Scrolling Testimonials Marquee
 * Performance-optimized: Pure CSS marquee with pause-on-hover, zero heavy libraries.
 */
const TwitterTestimonials = memo(() => {
  // Quadruple items array for a completely seamless, gap-free infinite scroll loop
  const marqueeList = [...TESTIMONIALS, ...TESTIMONIALS, ...TESTIMONIALS];

  return (
    <section
      id="testimonials-section"
      dir="rtl"
      className="py-16 sm:py-20 lg:py-24 bg-slate-50/60 border-t border-slate-100 relative overflow-hidden"
      aria-label="ثقة معتمدة من رواد الأعمال والقطاع غير الربحي"
    >
      <div className="container max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mb-10 sm:mb-14">
        
        {/* ── 1. Section Header ── */}
        <div className="text-center max-w-3xl mx-auto">
          {/* Top Pill Tag */}
          <div className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full badge-steel-blue-light font-semibold text-xs sm:text-sm mb-4 transition-transform duration-200 hover:scale-105">
            <span>شركاء النجاح والاعتمادات</span>
          </div>

          {/* Heading (H2) */}
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-[#0e3359] leading-tight mb-3.5 tracking-tight">
            ثقة معتمدة من رواد الأعمال والقطاع غير الربحي
          </h2>

          {/* Subtitle */}
          <p className="text-sm sm:text-base md:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed font-normal">
            آراء حقيقية من شركائنا الذين أتموا مشاريعهم بنجاح عبر منصة إنالة.
          </p>
        </div>

      </div>

      {/* ── 2. Infinite Horizontal Scrolling Marquee (Matching TwitterNews) ── */}
      <div className="relative w-full overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)] py-4">
        <div className="animate-marquee-rtl flex items-stretch gap-6 sm:gap-8 px-4">
          {marqueeList.map((item, index) => (
            <div
              key={`${item.id}-${index}`}
              className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-sm hover:shadow-xl hover:border-[#558baf]/40 hover:-translate-y-1.5 transition-all duration-300 flex flex-col justify-between shrink-0 w-[310px] sm:w-[360px] md:w-[390px] relative group"
            >
              <div>
                {/* Header: Stars & Quote Icon */}
                <div className="flex items-center justify-between mb-5">
                  <div className="flex items-center gap-1 text-amber-400" aria-label="تقييم 5 نجوم">
                    {[...Array(5)].map((_, i) => (
                      <FaStar key={i} className="w-3.5 h-3.5 fill-current" />
                    ))}
                  </div>
                  <div className="w-7 h-7 rounded-full bg-slate-50 flex items-center justify-center text-slate-300 group-hover:text-[#558baf] transition-colors">
                    <FaQuoteRight className="w-3 h-3" aria-hidden="true" />
                  </div>
                </div>

                {/* Testimonial Quote */}
                <p className="text-slate-700 text-sm sm:text-base leading-relaxed mb-6 font-medium">
                  "{item.quote}"
                </p>
              </div>

              {/* Author Profile Footer */}
              <div className="pt-4 border-t border-slate-100 flex items-center gap-3 mt-auto">
                {item.author.avatar ? (
                  <img
                    src={item.author.avatar}
                    alt={item.author.name}
                    className="w-10 h-10 rounded-full object-cover border border-slate-200 shrink-0"
                    loading="lazy"
                    decoding="async"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-slate-100 border border-slate-200 shrink-0 flex items-center justify-center text-slate-500 shadow-2xs">
                    <FaUser className="w-4 h-4 text-slate-400" aria-hidden="true" />
                  </div>
                )}
                <div className="min-w-0">
                  <h3 className="font-bold text-slate-900 text-xs sm:text-sm truncate">
                    {item.author.name}
                  </h3>
                  <p className="text-xs sm:text-[13px] text-slate-500 truncate mt-0.5 font-normal">
                    {item.author.role}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

    </section>
  );
});

TwitterTestimonials.displayName = "TwitterTestimonials";
export default TwitterTestimonials;

