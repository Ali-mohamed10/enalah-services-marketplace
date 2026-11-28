import { memo, useMemo } from "react";
import {
  HelpOutline,
  CheckCircleOutline,
  CardGiftcard,
  AccessTime,
  VerifiedUserOutlined,
} from "@mui/icons-material";

/**
 * ServiceAnswerSection — Answer-First Content Architecture for Service Pages.
 * 
 * Specifically designed for Saudi buyers and search/answer engines (AEO/GEO).
 * Strictly answers only questions supported by real service data:
 * - What the service is (title, category, seller)
 * - Scope & Features (if features exist)
 * - Deliverables / What buyer receives (if receive items exist)
 * - Execution duration (if deliveryTime exists)
 * - Pricing and payment protection (if price exists)
 * - Delivery process & platform escrow guarantee
 */
const ServiceAnswerSection = memo(({ service, owner, categoryRoute }) => {
  const ownerName = owner?.fullName || owner?.name || owner?.username || "مقدم الخدمة";
  const categoryTitle = categoryRoute?.title || service?.category || service?.mainCategory || "الخدمات المهنية";

  const features = useMemo(() => {
    if (!Array.isArray(service?.features)) return [];
    return service.features.filter((f) => typeof f === "string" && f.trim().length > 0);
  }, [service]);

  const receive = useMemo(() => {
    if (!Array.isArray(service?.receive)) return [];
    return service.receive.filter((r) => typeof r === "string" && r.trim().length > 0);
  }, [service]);

  const cleanDescriptionExcerpt = useMemo(() => {
    if (!service?.description || typeof service.description !== "string") return null;
    const firstParagraph = service.description
      .split(/\n\s*\n|\r\n\s*\r\n/)[0]
      ?.replace(/[\u200B-\u200D\uFEFF]/g, "")
      ?.trim();
    if (!firstParagraph || firstParagraph.length < 20) return null;
    return firstParagraph.length > 220 ? `${firstParagraph.slice(0, 220)}...` : firstParagraph;
  }, [service]);

  if (!service) return null;

  return (
    <section
      aria-labelledby="service-answers-heading"
      className="bg-white p-5 sm:p-7 rounded-2xl shadow-xs border border-slate-100 mb-6 text-right"
    >
      <div className="flex items-center gap-2 mb-6 pb-3 border-b border-slate-100">
        <span className="w-1.5 h-5 rounded-full bg-[#346888]" aria-hidden="true" />
        <h2 id="service-answers-heading" className="text-lg sm:text-xl font-bold text-gray-900">
          دليل وإجابات الخدمة الشائعة
        </h2>
      </div>

      <div className="space-y-6">
        {/* 1. ما هي هذه الخدمة؟ */}
        <article className="border-b border-slate-50 pb-5 last:border-b-0 last:pb-0">
          <h3 className="text-base sm:text-lg font-bold text-gray-900 mb-2 flex items-center gap-2">
            <HelpOutline fontSize="small" className="text-[#346888]" />
            <span>ما هي هذه الخدمة؟</span>
          </h3>
          <p className="text-[15px] sm:text-base font-semibold text-slate-800 leading-relaxed mb-2">
            «{service.title}» هي خدمة مهنية متخصصة تندرج ضمن قسم {categoryTitle}، يقدمها المستقل {ownerName} للمنشآت والأفراد في السعودية عبر منصة إنالة.
          </p>
          {cleanDescriptionExcerpt && (
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              {cleanDescriptionExcerpt}
            </p>
          )}
        </article>

        {/* 2. ماذا تشمل الخدمة وما مميزاتها؟ (Only if features exist) */}
        {features.length > 0 && (
          <article className="border-b border-slate-50 pb-5 last:border-b-0 last:pb-0">
            <h3 className="text-base sm:text-lg font-bold text-gray-900 mb-2 flex items-center gap-2">
              <CheckCircleOutline fontSize="small" className="text-emerald-600" />
              <span>ماذا تشمل هذه الخدمة وما هي مميزاتها؟</span>
            </h3>
            <p className="text-[15px] sm:text-base font-semibold text-slate-800 leading-relaxed mb-2.5">
              تتضمن الخدمة المزايا ونطاق العمل التالي المحدد بواسطة البائع:
            </p>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-2 pr-1">
              {features.map((feature, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-[15px] sm:text-base text-slate-800 leading-relaxed">
                  <span className="w-2 h-2 bg-emerald-500 rounded-full mt-2.5 shrink-0" aria-hidden="true" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
          </article>
        )}

        {/* 3. ما الذي سيحصل عليه العميل؟ (Only if receive items exist) */}
        {receive.length > 0 && (
          <article className="border-b border-slate-50 pb-5 last:border-b-0 last:pb-0">
            <h3 className="text-base sm:text-lg font-bold text-gray-900 mb-2 flex items-center gap-2">
              <CardGiftcard fontSize="small" className="text-sky-600" />
              <span>ما المخرجات التي سيتسلمها المشتري عند اكتمال الخدمة؟</span>
            </h3>
            <p className="text-[15px] sm:text-base font-semibold text-slate-800 leading-relaxed mb-2.5">
              عند إتمام العمل واعتماده، يحصل المشتري على المخرجات المحددة التالية:
            </p>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-2 pr-1">
              {receive.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-[15px] sm:text-base text-slate-800 leading-relaxed">
                  <span className="w-2 h-2 bg-sky-500 rounded-full mt-2.5 shrink-0" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </article>
        )}

        {/* 4. كم يستغرق تنفيذ الخدمة؟ (Only if deliveryTime exists) */}
        {service.deliveryTime && (
          <article className="border-b border-slate-50 pb-5 last:border-b-0 last:pb-0">
            <h3 className="text-base sm:text-lg font-bold text-gray-900 mb-2 flex items-center gap-2">
              <AccessTime fontSize="small" className="text-amber-600" />
              <span>كم يستغرق تنفيذ الخدمة؟</span>
            </h3>
            <p className="text-[15px] sm:text-base font-semibold text-slate-800 leading-relaxed mb-2">
              مدة التسليم المحددة لهذه الخدمة هي: {service.deliveryTime}.
            </p>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              يبدأ احتساب وقت التنفيذ فور تزويد البائع بكافة المتطلبات والبيانات اللازمة عبر نظام المحادثات الداخلي في إنالة.
            </p>
          </article>
        )}

        {/* 5. كيف يتم تنفيذ الخدمة وضمان الحقوق؟ */}
        <article>
          <h3 className="text-base sm:text-lg font-bold text-gray-900 mb-2 flex items-center gap-2">
            <VerifiedUserOutlined fontSize="small" className="text-[#346888]" />
            <span>كيف يتم تنفيذ الخدمة وضمان حقوق الطرفين؟</span>
          </h3>
          <p className="text-[15px] sm:text-base font-semibold text-slate-800 leading-relaxed mb-2">
            تتم كافة مراحل التواصل والاتفاق وتسليم الملفات عبر نظام الطلبات والمحادثات الموثق داخل منصة إنالة.
          </p>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            يحق للعميل مراجعة العمل وطلب تعديلات منطقية قبل اعتماد الطلب، وفي حال عدم الالتزام بالشروط يحق له طلب تدخل فريق الدعم لإلغاء الطلب واسترجاع المبلغ بأمان.
          </p>
        </article>
      </div>
    </section>
  );
});

ServiceAnswerSection.displayName = "ServiceAnswerSection";
export default ServiceAnswerSection;
