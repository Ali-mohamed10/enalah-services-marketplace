import { memo } from "react";
import { Link } from "react-router-dom";
import {
  HiOutlineCreditCard,
  HiOutlineCog6Tooth,
  HiOutlineInboxArrowDown,
  HiOutlineCheckCircle,
  HiOutlineScale,
} from "react-icons/hi2";

/**
 * AboutEscrowGuarantee — Visual 4-Step Escrow Guarantee System
 */
const AboutEscrowGuarantee = memo(() => {
  const steps = [
    {
      step: "01",
      icon: HiOutlineCreditCard,
      title: "دفع آمن في الحساب الوسيط",
      description: "تُسدد قيمة الخدمة عبر وسائل دفع مشفرة وتُحجز في حساب وسيط تابع للمنصة، دون أن تُحوّل للبائع مباشرة.",
    },
    {
      step: "02",
      icon: HiOutlineCog6Tooth,
      title: "تنفيذ العمل باطمئنان",
      description: "يباشر المستقل تنفيذ المهام المتفق عليها عبر غرفة المحادثة الموثقة، وهو مطمئن لوجود مستحقاته المالية بالكامل.",
    },
    {
      step: "03",
      icon: HiOutlineInboxArrowDown,
      title: "استلام المخرجات والمراجعة",
      description: "يستلم المشتري المخرجات ويفحص جودتها ومطابقتها للمواصفات، مع حقه الكامل في طلب التعديلات التعاقدية.",
    },
    {
      step: "04",
      icon: HiOutlineCheckCircle,
      title: "تحرير المبلغ وفاتورة ضريبية",
      description: "عند موافقة المشتري، يُحرر الرصيد لمحفظة البائع مع إصدار فاتورة ضريبية نظامية تثبت المعاملة.",
    },
  ];

  return (
    <section className="py-14 sm:py-18 bg-slate-50/70 border-y border-slate-200/80" aria-label="آلية الضمان المالي">
      <div className="container max-w-5xl mx-auto px-4 sm:px-6">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs font-bold uppercase tracking-wider text-[#346888] bg-[#558baf]/10 px-3 py-1 rounded-full border border-[#558baf]/20 inline-block mb-3">
            حماية كاملة 100%
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 leading-snug">
            كيف يحمي نظام الحساب الوسيط (Escrow) تعاملاتك؟
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-2">
            صُممت منصة إنالة لتقضي تماماً على مخاطر التعامل الرقمي المجهول وتضمن حقوق المشتري والبائع على حد سواء.
          </p>
        </div>

        {/* 4 Steps Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-10">
          {steps.map((item, idx) => {
            const IconComp = item.icon;
            return (
              <div
                key={idx}
                className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs relative flex flex-col justify-between"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 rounded-xl bg-[#558baf]/10 text-[#346888] flex items-center justify-center font-bold">
                    <IconComp className="w-5 h-5" />
                  </div>
                  <span className="text-2xl font-black font-mono text-slate-300">
                    {item.step}
                  </span>
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 mb-2">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Dispute Resolution Note */}
        <div className="bg-gradient-to-r from-[#0e3359] to-[#1c4870] rounded-2xl p-6 text-white flex flex-col sm:flex-row items-center justify-between gap-5 shadow-sm">
          <div className="flex items-start gap-4 text-right">
            <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center text-amber-300 shrink-0">
              <HiOutlineScale className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm sm:text-base font-bold text-white mb-1">
                ماذا يحدث في حال حدوث خلاف أو عدم مطابقة المخرجات؟
              </h4>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-2xl">
                يتدخل فريق الوساطة والتحكيم في منصة إنالة لمراجعة شروط الاتفاق والمخرجات المسلوبة واتخاذ قرار عادل بإلغاء الطلب واسترداد الرصيد كاملاً لمحفظتك، أو إلزام البائع بالتعديل.
              </p>
            </div>
          </div>
          <Link
            to="/complaints-policy"
            className="shrink-0 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs sm:text-sm font-bold text-white transition-colors"
          >
            سياسة معالجة النزاعات ←
          </Link>
        </div>
      </div>
    </section>
  );
});

AboutEscrowGuarantee.displayName = "AboutEscrowGuarantee";

export default AboutEscrowGuarantee;
