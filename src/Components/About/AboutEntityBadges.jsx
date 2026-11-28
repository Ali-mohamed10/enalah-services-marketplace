import { memo } from "react";
import { HiOutlineBuildingOffice2, HiOutlineShieldCheck, HiOutlineDocumentText, HiOutlineArrowTopRightOnSquare } from "react-icons/hi2";
import visaMastercard from "../../assets/imgs/visa-mastercard.webp";
import mada from "../../assets/imgs/mada.webp";

/**
 * AboutEntityBadges — Official Verification, Commercial Register & ZATCA Tax Credentials
 */
const AboutEntityBadges = memo(() => {
  return (
    <section
      className="py-12 sm:py-16 bg-slate-50/80 border-b border-slate-200/80"
      aria-label="بيانات التوثيق والاعتماد الرسمي"
    >
      <div className="container max-w-5xl mx-auto px-4 sm:px-6">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="text-xs font-bold uppercase tracking-wider text-[#346888] bg-[#558baf]/10 px-3 py-1 rounded-full border border-[#558baf]/20 inline-block mb-3">
            الموثوقية والامتثال النظامي
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 leading-snug">
            بيانات التوثيق والتراخيص المعتمدة
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-2">
            تمارس شركة إنالة الإدارية أعمالها في المملكة العربية السعودية بموجب التراخيص والأنظمة الرسمية الصادرة من الجهات المعنية.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
          {/* Card 1: Official Saudi Company */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-xl bg-[#558baf]/10 text-[#346888] flex items-center justify-center mb-4">
                <HiOutlineBuildingOffice2 className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900 mb-1">
                شركة إنالة الإدارية
              </h3>
              <p className="text-xs text-slate-500 mb-4">
                منشأة سعودية رسمية مسجلة وموثقة لممارسة أنشطة وساطة الأعمال الإدارية.
              </p>
            </div>

            <div className="space-y-2 text-xs border-t border-slate-100 pt-4">
              <div className="flex justify-between items-center py-1">
                <span className="text-slate-500 font-medium">السجل التجاري:</span>
                <span className="font-mono text-slate-900 font-bold bg-slate-100 px-2 py-0.5 rounded-md">
                  1009193360
                </span>
              </div>
              <div className="flex justify-between items-center py-1">
                <span className="text-slate-500 font-medium">الرقم الضريبي (ZATCA):</span>
                <span className="font-mono text-slate-900 font-bold bg-slate-100 px-2 py-0.5 rounded-md">
                  312852606400003
                </span>
              </div>
              <div className="flex justify-between items-center py-1">
                <span className="text-slate-500 font-medium">الرقم الوطني الموحد:</span>
                <span className="font-mono text-slate-900 font-bold bg-slate-100 px-2 py-0.5 rounded-md">
                  7048860626
                </span>
              </div>
            </div>
          </div>

          {/* Card 2: Saudi Business Center Verification */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
                <HiOutlineShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900 mb-1">
                المركز السعودي للأعمال
              </h3>
              <p className="text-xs text-slate-500 mb-4">
                موثق رسمياً في منصة الأعمال التابعة لوزارة التجارة لحماية التعاملات الرقمية.
              </p>
            </div>

            <div className="border-t border-slate-100 pt-4">
              <div className="flex justify-between items-center py-1 mb-3 text-xs">
                <span className="text-slate-500 font-medium">رقم التوثيق المعتمد:</span>
                <span className="font-mono text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-md">
                  0000161936
                </span>
              </div>
              <a
                href="https://eauthenticate.saudibusiness.gov.sa/inquiry"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors shadow-xs"
                aria-label="تحقق من التوثيق في المركز السعودي للأعمال"
              >
                <span>التحقق عبر المنصة الحكومية</span>
                <HiOutlineArrowTopRightOnSquare className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          {/* Card 3: Secure Payments & Invoicing */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mb-4">
                <HiOutlineDocumentText className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900 mb-1">
                الدفع الإلكتروني والفوترة
              </h3>
              <p className="text-xs text-slate-500 mb-4">
                بوابات دفع مشفرة ومتوافقة مع متطلبات البنك المركزي السعودي وفواتير معتمدة.
              </p>
            </div>

            <div className="border-t border-slate-100 pt-4">
              <div className="text-[11px] text-slate-500 mb-2 font-medium">
                البطاقات والوسائل المدعومة:
              </div>
              <div className="flex items-center gap-3">
                <div className="bg-slate-50 rounded-xl px-3 py-1.5 border border-slate-200 flex items-center justify-center h-10 w-24">
                  <img
                    src={mada}
                    alt="بطاقة مدى السعودية"
                    className="max-h-6 w-auto object-contain"
                    width={56}
                    height={24}
                    loading="lazy"
                  />
                </div>
                <div className="bg-slate-50 rounded-xl px-3 py-1.5 border border-slate-200 flex items-center justify-center h-10 w-24">
                  <img
                    src={visaMastercard}
                    alt="فيزا وماستركارد"
                    className="max-h-6 w-auto object-contain"
                    width={56}
                    height={24}
                    loading="lazy"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
});

AboutEntityBadges.displayName = "AboutEntityBadges";

export default AboutEntityBadges;
