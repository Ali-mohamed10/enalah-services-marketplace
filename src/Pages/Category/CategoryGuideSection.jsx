import { memo } from "react";
import {
  HelpOutline,
  AppsOutlined,
  GroupOutlined,
  BadgeOutlined,
  CheckCircleOutline,
} from "@mui/icons-material";

/**
 * CategoryGuideSection — Answer-First Architectural Guide for Category Pages.
 * 
 * Provides structured, genuine, and differentiated content explaining:
 * - What the category means
 * - What services are included
 * - Who typically needs these services
 * - What types of professionals provide them
 * - Actionable criteria to choose the right service
 */
const CategoryGuideSection = memo(({ categoryTitle, guide }) => {
  if (!guide || !guide.meaning) return null;

  const {
    meaning,
    includedServices = [],
    targetAudience = [],
    professionals = [],
    howToChoose = [],
  } = guide;

  return (
    <section
      aria-labelledby="category-guide-heading"
      className="container mx-auto px-4 md:px-6 pb-14 text-right"
    >
      <div className="bg-white border border-slate-200/80 rounded-2xl p-5 sm:p-8 shadow-xs">
        {/* Header */}
        <div className="flex items-center gap-2 mb-8 pb-4 border-b border-slate-100">
          <span className="w-1.5 h-6 rounded-full bg-[#346888]" aria-hidden="true" />
          <h2
            id="category-guide-heading"
            className="text-lg sm:text-xl md:text-2xl font-bold text-gray-900"
          >
            دليل خدمات {categoryTitle} والمعايير المهنية
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8">
          {/* 1. What it means */}
          <article className="bg-slate-50/60 p-4 sm:p-5 rounded-xl border border-slate-100">
            <h3 className="text-base sm:text-lg font-bold text-gray-900 mb-2.5 flex items-center gap-2">
              <HelpOutline fontSize="small" className="text-[#346888]" />
              <span>ماذا يعني تصنيف {categoryTitle}؟</span>
            </h3>
            <p className="text-[15px] sm:text-base font-semibold text-slate-800 leading-relaxed">
              {meaning}
            </p>
          </article>

          {/* 2. Included services */}
          {includedServices.length > 0 && (
            <article className="bg-slate-50/60 p-4 sm:p-5 rounded-xl border border-slate-100">
              <h3 className="text-base sm:text-lg font-bold text-gray-900 mb-2.5 flex items-center gap-2">
                <AppsOutlined fontSize="small" className="text-sky-700" />
                <span>ما هي أبرز الخدمات المشمولة في هذا القسم؟</span>
              </h3>
              <p className="text-[15px] sm:text-base font-medium text-slate-700 mb-3 leading-relaxed">
                يضم هذا التصنيف حلولاً مهنية متعددة تشمل ما يلي:
              </p>
              <ul className="space-y-2.5">
                {includedServices.map((srv, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-[15px] sm:text-base text-slate-800 leading-relaxed"
                  >
                    <span
                      className="w-2 h-2 bg-sky-600 rounded-full mt-2.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{srv}</span>
                  </li>
                ))}
              </ul>
            </article>
          )}

          {/* 3. Who needs this */}
          {targetAudience.length > 0 && (
            <article className="bg-slate-50/60 p-4 sm:p-5 rounded-xl border border-slate-100">
              <h3 className="text-base sm:text-lg font-bold text-gray-900 mb-2.5 flex items-center gap-2">
                <GroupOutlined fontSize="small" className="text-emerald-700" />
                <span>لمن تناسب هذه الخدمات ومن يحتاجها؟</span>
              </h3>
              <p className="text-[15px] sm:text-base font-medium text-slate-700 mb-3 leading-relaxed">
                تخدم هذه الفئة شريحة واسعة من الجهات والمستفيدين في المملكة:
              </p>
              <ul className="space-y-2.5">
                {targetAudience.map((aud, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-[15px] sm:text-base text-slate-800 leading-relaxed"
                  >
                    <span
                      className="w-2 h-2 bg-emerald-600 rounded-full mt-2.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{aud}</span>
                  </li>
                ))}
              </ul>
            </article>
          )}

          {/* 4. Types of professionals */}
          {professionals.length > 0 && (
            <article className="bg-slate-50/60 p-4 sm:p-5 rounded-xl border border-slate-100">
              <h3 className="text-base sm:text-lg font-bold text-gray-900 mb-2.5 flex items-center gap-2">
                <BadgeOutlined fontSize="small" className="text-indigo-700" />
                <span>من هم المتخصصون الذين يقدمون هذه الخدمات؟</span>
              </h3>
              <p className="text-[15px] sm:text-base font-medium text-slate-700 mb-3 leading-relaxed">
                يقدم خدمات هذا القسم كوادر ومستقلون ذوو كفاءات متخصصة تشمل:
              </p>
              <ul className="space-y-2.5">
                {professionals.map((prof, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-[15px] sm:text-base text-slate-800 leading-relaxed"
                  >
                    <span
                      className="w-2 h-2 bg-indigo-600 rounded-full mt-2.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{prof}</span>
                  </li>
                ))}
              </ul>
            </article>
          )}
        </div>

        {/* 5. How to choose (Full Width) */}
        {howToChoose.length > 0 && (
          <article className="mt-8 pt-6 border-t border-slate-100">
            <h3 className="text-base sm:text-lg font-bold text-gray-900 mb-2.5 flex items-center gap-2">
              <CheckCircleOutline fontSize="small" className="text-amber-600" />
              <span>كيف تختار الخدمة الأنسب لمنشأتك في هذا التصنيف؟</span>
            </h3>
            <p className="text-[15px] sm:text-base font-medium text-slate-700 mb-4 leading-relaxed">
              لضمان تنفيذ العمل بأعلى جودة وتفادي أي سوء تفاهم، نوصي باتباع الخطوات التالية:
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {howToChoose.map((tip, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-3 p-3.5 rounded-lg bg-white border border-slate-100"
                >
                  <span className="w-6 h-6 rounded-full bg-amber-50 text-amber-800 text-xs sm:text-sm font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <span className="text-[15px] sm:text-base text-slate-800 leading-relaxed">
                    {tip}
                  </span>
                </div>
              ))}
            </div>
          </article>
        )}
      </div>
    </section>
  );
});

CategoryGuideSection.displayName = "CategoryGuideSection";
export default CategoryGuideSection;
