import { useMemo } from "react";
import { Link } from "react-router-dom";
import CategoriesSection from "../../Components/Home/CategoriesSection";
import SEO from "../../Components/SEO/SEO";
import Breadcrumbs from "../../Components/SEO/Breadcrumbs";
import {
  pagesSeoConfig,
  generateBreadcrumbSchema,
  generateCollectionPageSchema,
} from "../../data/seoConfig";
import {
  FaUsers,
  FaCalculator,
  FaScaleBalanced,
  FaGlobe,
  FaBriefcase,
  FaDiagramProject,
} from "react-icons/fa6";

const PRIORITY_CATEGORIES = [
  { id: "hr-services", title: "الموارد البشرية", icon: FaUsers },
  { id: "finance-accounting", title: "المحاسبة والمالية", icon: FaCalculator },
  { id: "legal-governance", title: "الحوكمة والقانون", icon: FaScaleBalanced },
  { id: "e-services", title: "الخدمات الإلكترونية", icon: FaGlobe },
  { id: "admin-services", title: "خدمات إدارية", icon: FaBriefcase },
  { id: "project-management", title: "إدارة المشاريع", icon: FaDiagramProject },
];

function MainCategory() {
  const breadcrumbItems = useMemo(
    () => [
      { name: "الرئيسية", url: "/" },
      { name: "التصنيفات", url: "/categories" },
    ],
    []
  );

  const breadcrumbSchema = useMemo(
    () => generateBreadcrumbSchema(breadcrumbItems),
    [breadcrumbItems]
  );

  const collectionSchema = useMemo(
    () =>
      generateCollectionPageSchema({
        name: pagesSeoConfig.categories.title,
        description: pagesSeoConfig.categories.description,
        path: "/categories",
      }),
    []
  );

  const structuredData = useMemo(
    () => [breadcrumbSchema, collectionSchema].filter(Boolean),
    [breadcrumbSchema, collectionSchema]
  );

  return (
    <section dir="rtl" className="w-full">
      <SEO
        title={pagesSeoConfig.categories.title}
        description={pagesSeoConfig.categories.description}
        keywords={pagesSeoConfig.categories.keywords}
        canonicalUrl="/categories"
        ogImageAlt="تصنيفات الخدمات على إنالة"
        structuredData={structuredData}
      />

      {/* ── Royal Navy Hero Header (High Performance, Zero GPU Glitch) ── */}
      <header
        style={{ contain: "paint layout" }}
        className="relative bg-gradient-to-br from-[#0e3359] via-[#163f68] to-[#346888] text-white pt-8 pb-12 sm:pb-14 px-4 sm:px-6 lg:px-8 overflow-hidden shadow-lg will-change-auto"
      >
        {/* Ambient Glows (pure hardware-accelerated CSS layers - zero GPU glitch) */}
        <div
          className="absolute inset-0 overflow-hidden pointer-events-none z-0 transform-gpu"
          aria-hidden="true"
        >
          <div className="absolute top-[-20%] right-[-10%] w-[450px] h-[450px] bg-[radial-gradient(circle,rgba(85,139,175,0.25),transparent_70%)]" />
          <div className="absolute bottom-[-20%] left-[-10%] w-[450px] h-[450px] bg-[radial-gradient(circle,rgba(14,51,89,0.85),transparent_70%)]" />
          <div className="absolute top-1/2 left-1/3 -translate-y-1/2 w-[350px] h-[350px] bg-[radial-gradient(circle,rgba(212,160,23,0.1),transparent_70%)]" />
        </div>

        <div className="container max-w-6xl mx-auto relative z-10">
          {/* Breadcrumbs */}
          <div className="mb-5">
            <Breadcrumbs items={breadcrumbItems} variant="light" />
          </div>

          <div className="max-w-3xl">
            {/* H1 Heading */}
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight leading-tight sm:leading-snug mb-3.5">
              تصفح تصنيفات الخدمات
            </h1>

            {/* Subtitle */}
            <p className="text-xs sm:text-sm md:text-base text-white/85 leading-relaxed mb-8 max-w-2xl font-normal">
              اختر المجال الأنسب لاحتياج منشأتك للوصول الفوري إلى نخبة المستقلين والخبراء المعتمدين في كافة التخصصات الإدارية والمهنية بضمان مالي كامل.
            </p>

            {/* Fast-Access Category Filter Bar */}
            <div className="flex flex-col gap-2.5">
              <span className="text-xs font-semibold text-white/70 tracking-wider">
                التصنيفات الأكثر طلباً:
              </span>
              <nav aria-label="تصنيفات شائعة" className="flex flex-wrap items-center gap-2 sm:gap-2.5">
                {PRIORITY_CATEGORIES.map((cat) => {
                  const Icon = cat.icon;
                  return (
                    <Link
                      key={cat.id}
                      to={`/category/${cat.id}`}
                      className="group inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/12 hover:bg-white/20 border border-white/20 hover:border-white/40 text-white text-xs sm:text-sm font-medium shadow-2xs hover:shadow-md transition-[transform,background-color,border-color] duration-150 hover:-translate-y-0.5 active:scale-95 will-change-transform cursor-pointer"
                    >
                      <Icon className="w-3.5 h-3.5 text-[#f5c542] group-hover:scale-110 transition-transform duration-150" aria-hidden="true" />
                      <span>{cat.title}</span>
                    </Link>
                  );
                })}

                {/* Missing Service CTA Button */}
                <Link
                  to="/missing-services"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500/25 to-amber-600/25 hover:from-amber-500/35 hover:to-amber-600/35 border border-amber-400/40 text-amber-200 hover:text-white text-xs sm:text-sm font-bold shadow-2xs hover:shadow-md transition-[transform,background-color,color] duration-150 hover:-translate-y-0.5 active:scale-95 will-change-transform cursor-pointer"
                >
                  <span>✨ اطلب خدمة مخصصة</span>
                </Link>
              </nav>
            </div>
          </div>
        </div>
      </header>

      {/* Category Cards Matrix (header omitted on dedicated page to avoid duplication) */}
      <CategoriesSection showHeader={false} />
    </section>
  );
}

export default MainCategory;
