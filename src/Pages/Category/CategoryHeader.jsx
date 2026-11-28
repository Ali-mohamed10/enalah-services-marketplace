import { memo, useMemo } from "react";
import Breadcrumbs from "../../Components/SEO/Breadcrumbs";
import {
  FaLayerGroup,
  FaUserTie,
  FaUsers,
  FaCalculator,
  FaScaleBalanced,
  FaScaleUnbalanced,
  FaBullhorn,
  FaLaptopCode,
  FaChalkboardUser,
  FaTruck,
  FaHandHoldingHeart,
  FaGlobe,
  FaDiagramProject,
  FaBriefcase,
  FaBuilding,
  FaBoxesStacked,
  FaHandHoldingDollar,
} from "react-icons/fa6";

const ICON_MAP = {
  FaLayerGroup,
  FaUserTie,
  FaUsers,
  FaCalculator,
  FaScaleBalanced,
  FaScaleUnbalanced,
  FaBullhorn,
  FaLaptopCode,
  FaChalkboardUser,
  FaChalkboardTeacher: FaChalkboardUser,
  FaTruck,
  FaHandHoldingHeart,
  FaGlobe,
  FaDiagramProject,
  FaBriefcase,
  FaBuilding,
  FaBoxesStacked,
  FaHandHoldingDollar,
};

/**
 * CategoryHeader — Ultra High-Performance Royal Navy Hero for Category Pages
 * Optimized for 60/120fps scrolling and instant mobile paint:
 * - Zero expensive CSS backdrop-filter blur passes
 * - Hardware-accelerated ambient glows (transform-gpu)
 * - CSS containment (contain: paint layout) to isolate repaints
 * - Memoized icon resolution and subcategory list
 */
const CategoryHeader = memo(
  ({ category = {}, h1, subtitle, breadcrumbs = [], intro, options = [] }) => {
    const heading = h1 || category?.title || "تصفح الخدمات";
    const supportText = subtitle || category?.description;

    const IconComponent = useMemo(() => {
      return ICON_MAP[category?.icon] ?? FaLayerGroup;
    }, [category?.icon]);

    return (
      <header
        dir="rtl"
        style={{ contain: "paint layout" }}
        className="relative bg-gradient-to-br from-[#0e3359] via-[#163f68] to-[#346888] text-white pt-8 pb-12 sm:pb-14 px-4 sm:px-6 lg:px-8 overflow-hidden shadow-lg will-change-auto"
        aria-label={`قسم خدمات ${heading}`}
      >
        {/* ── Ambient Background Glows (pure hardware-accelerated CSS layers - zero GPU glitch) ── */}
        <div
          className="absolute inset-0 overflow-hidden pointer-events-none z-0 transform-gpu"
          aria-hidden="true"
        >
          <div className="absolute top-[-20%] right-[-10%] w-[450px] h-[450px] bg-[radial-gradient(circle,rgba(85,139,175,0.25),transparent_70%)]" />
          <div className="absolute bottom-[-20%] left-[-10%] w-[450px] h-[450px] bg-[radial-gradient(circle,rgba(14,51,89,0.85),transparent_70%)]" />
          <div className="absolute top-1/2 left-1/3 -translate-y-1/2 w-[350px] h-[350px] bg-[radial-gradient(circle,rgba(212,160,23,0.1),transparent_70%)]" />
        </div>

        <div className="container max-w-5xl mx-auto relative z-10 text-center flex flex-col items-center">
          {/* Integrated Breadcrumbs */}
          {Array.isArray(breadcrumbs) && breadcrumbs.length > 0 && (
            <div className="w-full flex justify-start mb-6">
              <Breadcrumbs items={breadcrumbs} variant="light" />
            </div>
          )}

          {/* Icon Squircle — Clean solid alpha with border instead of heavy backdrop-blur */}
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white/12 border border-white/25 shadow-lg flex items-center justify-center text-3xl sm:text-4xl text-[#f5c542] mb-4 transition-transform duration-200 hover:scale-105 will-change-transform">
            <IconComponent aria-hidden="true" />
          </div>

          {/* Top Pill Tag */}
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/20 text-xs sm:text-sm font-semibold text-white mb-3 shadow-xs">
            <span>تصنيف معتمد</span>
            <span role="img" aria-label="السعودية">
              🇸🇦
            </span>
          </div>

          {/* Main H1 */}
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight leading-tight sm:leading-snug mb-3.5">
            {heading}
          </h1>

          {/* Subtitle */}
          {supportText && (
            <p className="text-sm sm:text-base md:text-lg text-white/85 max-w-2xl mx-auto leading-relaxed font-normal mb-4">
              {supportText}
            </p>
          )}

          {/* Optional Intro Paragraph */}
          {intro && (
            <p className="text-xs sm:text-sm text-white/75 max-w-2xl mx-auto leading-relaxed font-normal mb-5">
              {intro}
            </p>
          )}

          {/* Subcategory Pills — Clean performant alpha without backdrop-blur overhead */}
          {Array.isArray(options) && options.length > 0 && (
            <nav
              aria-label="تخصصات التصنيف"
              className="flex flex-wrap items-center justify-center gap-2 mt-2 max-w-3xl"
            >
              {options.map((option) => (
                <span
                  key={option}
                  className="text-xs sm:text-sm font-medium px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white/90 shadow-2xs transition-colors duration-150"
                >
                  {option}
                </span>
              ))}
            </nav>
          )}
        </div>
      </header>
    );
  },
);

CategoryHeader.displayName = "CategoryHeader";
export default CategoryHeader;
