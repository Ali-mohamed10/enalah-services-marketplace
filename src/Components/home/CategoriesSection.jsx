import { memo } from "react";
import { Link } from "react-router-dom";
import { categories } from "../../data/serviceData";
// Tree-shakeable named icon imports for minimal JS bundle size
import {
  FaLayerGroup,
  FaBriefcase,
  FaUsers,
  FaCalculator,
  FaScaleBalanced,
  FaScaleUnbalanced,
  FaBullhorn,
  FaLaptopCode,
  FaChalkboardUser,
  FaTruck,
  FaHandHoldingDollar,
  FaGlobe,
  FaBuilding,
  FaBoxesStacked,
  FaArrowLeft,
} from "react-icons/fa6";

// Map icon strings to icon components safely with fallback
const ICON_MAP = {
  FaLayerGroup,
  FaBriefcase,
  FaUsers,
  FaCalculator,
  FaScaleBalanced,
  FaScaleUnbalanced,
  FaBullhorn,
  FaLaptopCode,
  FaChalkboardUser,
  FaChalkboardTeacher: FaChalkboardUser,
  FaTruck,
  FaHandHoldingDollar,
  FaGlobe,
  FaBuilding,
  FaBoxesStacked,
};

const getCategoryIcon = (iconName) => {
  const IconComponent = ICON_MAP[iconName] ?? FaLayerGroup;
  return <IconComponent aria-hidden="true" />;
};

/**
 * CategoriesSection — High-Conversion Category Matrix matching Figma node 1:188
 * Performance-optimized: React.memo, CSS transitions, responsive grid, zero heavy JS.
 */
const CategoriesSection = memo(({ showHeader = true }) => {
  // Exclude only 'all-services' so all 12 categories (including 'Other') are displayed
  const displayCategories = categories.filter(
    (cat) => cat.id !== "all-services"
  );

  return (
    <section
      id="categories-section"
      dir="rtl"
      className={`${showHeader ? "py-16 sm:py-20 lg:py-24" : "pt-8 pb-16 sm:pb-20 lg:pb-24"} bg-gradient-to-b from-[#f8fafc] via-white to-[#f8fafc] border-t border-slate-100`}
      aria-label="تصنيفات الخدمات الإدارية والمهنية"
    >
      <div className="container max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* ── 1. Section Header (Matching Figma 1:190) ── */}
        {showHeader && (
          <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-16">
            {/* Top Pill Tag */}
            <div className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full badge-steel-blue-light font-semibold text-xs sm:text-sm mb-4 transition-transform duration-200 hover:scale-105">
              <span>مجالات متخصصة ومصنفة</span>
            </div>

            {/* Heading (H2) */}
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-[#0e3359] leading-tight mb-3 tracking-tight">
              استكشف الخدمات الإدارية والمهنية حسب احتياج منظمتك
            </h2>

            {/* Subtitle */}
            <p className="text-sm sm:text-base md:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed font-normal">
              تصفح نخبة الخدمات المصنفة بعناية لتمكين الشركات الناشئة، المؤسسات التجارية، والجمعيات غير الربحية في المملكة.
            </p>
          </div>
        )}

        {/* ── 2. Category Grid (Matching Figma 1:197) ── */}
        <div
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 sm:gap-6"
          style={{ contentVisibility: "auto", containIntrinsicSize: "auto 320px" }}
        >
          {displayCategories.map((category) => (
            <Link
              key={category.id}
              to={`/category/${category.id}`}
              className="group bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs hover:shadow-xl hover:border-[#558baf]/40 hover:-translate-y-1.5 transition-all duration-300 flex flex-col justify-between text-right relative overflow-hidden focus:outline-hidden focus:ring-2 focus:ring-[#346888]"
              aria-label={`تصفح خدمات ${category.title}`}
            >
              {/* Subtle top active bar on hover */}
              <div className="absolute top-0 right-0 left-0 h-1 bg-[#346888] scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-right" />

              <div>
                {/* Icon Container */}
                <div className="w-14 h-14 rounded-2xl bg-[#346888]/10 text-[#346888] group-hover:bg-[#346888] group-hover:text-white flex items-center justify-center text-2xl transition-all duration-300 mb-4 shrink-0 shadow-xs">
                  {getCategoryIcon(category.icon)}
                </div>

                {/* Title */}
                <h3 className="text-base sm:text-lg font-bold text-slate-900 group-hover:text-[#346888] transition-colors mb-2 leading-snug">
                  {category.title}
                </h3>

                {/* Description */}
                <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed line-clamp-2 mb-4 font-normal">
                  {category.description}
                </p>
              </div>

              {/* Bottom Action Row */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-between mt-auto">
                <span className="inline-flex items-center text-xs font-semibold px-2.5 py-1 rounded-md bg-[#558baf]/10 text-[#346888] border border-[#558baf]/30 group-hover:bg-[#558baf] group-hover:text-white group-hover:border-[#558baf] transition-colors">
                  عرض الخدمات
                </span>
                <span className="text-slate-400 group-hover:text-[#558baf] transition-transform duration-200 group-hover:-translate-x-1.5 text-xs">
                  <FaArrowLeft aria-hidden="true" />
                </span>
              </div>
            </Link>
          ))}
        </div>

        {/* ── 3. Section Footer / CTA (Matching Figma 1:326) ── */}
        <div className="mt-14 sm:mt-16 text-center flex flex-col items-center gap-3">
          <p className="text-base sm:text-lg font-medium text-slate-600">
            تبحث عن خدمات مخصصة؟
          </p>
          <Link
            to="/category/all-services"
            className="inline-flex items-center gap-2.5 px-7 sm:px-8 py-3 sm:py-3.5 rounded-full border-2 border-[#346888] text-[#346888] hover:bg-[#346888] hover:text-white font-bold text-sm sm:text-base shadow-sm transition-all duration-200 cursor-pointer active:scale-95 group"
            aria-label="عرض وتصفح جميع الخدمات المتاحة"
          >
            <span>تصفح جميع الخدمات المتاحة في المنصة</span>
            <span className="transition-transform duration-200 group-hover:-translate-x-1">
              <FaArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
          </Link>
        </div>

      </div>
    </section>
  );
});

CategoriesSection.displayName = "CategoriesSection";
export default CategoriesSection;
