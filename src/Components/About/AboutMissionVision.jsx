import { memo } from "react";
import { HiOutlineEye, HiOutlineRocketLaunch, HiOutlineScale, HiOutlineCheckBadge, HiOutlineHeart, HiOutlineLockClosed } from "react-icons/hi2";

/**
 * AboutMissionVision — Vision, Mission and Core Values of Enalah
 */
const AboutMissionVision = memo(() => {
  const values = [
    {
      icon: HiOutlineLockClosed,
      color: "text-[#346888] bg-[#558baf]/10",
      title: "الأمان المالي والوساطة العادلة",
      description: "حفظ أموال المشتري في حساب وسيط، وضمان استحقاقات البائع فور تسليم المخرجات المتفق عليها.",
    },
    {
      icon: HiOutlineScale,
      color: "text-amber-600 bg-amber-50",
      title: "الامتثال للأنظمة واللوائح",
      description: "التوافق التام مع بيئة الأعمال السعودية، متطلبات الزكاة والضريبة، ولوائح العمل الحر.",
    },
    {
      icon: HiOutlineCheckBadge,
      color: "text-emerald-600 bg-emerald-50",
      title: "الجودة والاحترافية",
      description: "استقطاب كفاءات إدارية ذات خبرة، مع إتاحة تقييمات حقيقية نابعة من طلبات مكتملة فقط.",
    },
    {
      icon: HiOutlineHeart,
      color: "text-rose-600 bg-rose-50",
      title: "تمكين الكفاءات الوطنية",
      description: "فتح آفاق دخل مستدام ونمو مهني للمستقلين والمستشارات الإداريات في جميع مناطق المملكة.",
    },
  ];

  return (
    <section className="py-14 sm:py-18 bg-white" aria-label="رؤية ورسالة وقيم المنصة">
      <div className="container max-w-5xl mx-auto px-4 sm:px-6">
        {/* Vision & Mission Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8 mb-14">
          {/* Vision */}
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0e3359] to-[#1c4870] text-white p-7 sm:p-8 shadow-md">
            <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center mb-4 text-amber-300">
              <HiOutlineEye className="w-6 h-6" />
            </div>
            <h2 className="text-xl sm:text-2xl font-black mb-3 text-white">
              رؤيتنا (Our Vision)
            </h2>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-normal">
              أن نكون المرجع الرقمي والسوق الأول في المملكة العربية السعودية لحلول وخدمات الإسناد الإداري والمهني، ونموذجاً يُحتذى به في الموثوقية وكفاءة إنجاز الأعمال للمنظمات من مختلف الأحجام.
            </p>
          </div>

          {/* Mission */}
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 to-slate-800 text-white p-7 sm:p-8 shadow-md">
            <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center mb-4 text-emerald-300">
              <HiOutlineRocketLaunch className="w-6 h-6" />
            </div>
            <h2 className="text-xl sm:text-2xl font-black mb-3 text-white">
              رسالتنا (Our Mission)
            </h2>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-normal">
              تمكين الشركات ورواد الأعمال والقطاع غير الربحي من الوصول الفوري والمرن لكفاءات إدارية ومهنية متخصصة تسهم في تسريع أعمالهم وتقليص تكاليف التشغيل الثابتة، مع حماية حقوق كافة الأطراف بضمان مالي لا مساومة فيه.
            </p>
          </div>
        </div>

        {/* Core Values */}
        <div>
          <div className="text-center max-w-xl mx-auto mb-10">
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 leading-snug">
              القيم التي نبني عليها كل تعامل
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1.5">
              مبادئ مهنية وأخلاقية تحكم كل طلب وعقد يتم عبر منصة إنالة
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {values.map((v, idx) => {
              const IconComp = v.icon;
              return (
                <div
                  key={idx}
                  className="bg-slate-50 rounded-2xl p-5 border border-slate-200/80 hover:border-[#558baf]/40 transition-colors flex flex-col"
                >
                  <div className={`w-10 h-10 rounded-xl ${v.color} flex items-center justify-center mb-3.5`}>
                    <IconComp className="w-5 h-5" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 mb-2">
                    {v.title}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed mt-auto">
                    {v.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
});

AboutMissionVision.displayName = "AboutMissionVision";

export default AboutMissionVision;
