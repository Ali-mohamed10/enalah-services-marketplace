import { useState, useEffect, useMemo } from "react";
import { useParams, Link } from "react-router-dom";
import { categories } from "../../data/serviceData";
import CategoryHeader from "./CategoryHeader";
import CategorySortBar from "./CategorySortBar";
import ServicesList from "./ServicesList";
import CategoryFaqs from "./CategoryFaqs";
import CategoryGuideSection from "./CategoryGuideSection";
import BlogRelatedSection from "../../Components/Blog/BlogRelatedSection";
import SEO from "../../Components/SEO/SEO";
import Breadcrumbs from "../../Components/SEO/Breadcrumbs";
import useServices from "../../hooks/useServices";
import useOwnersForServices from "../../hooks/useOwnersForServices";
import {
  categorySeoData,
  defaultKeywords,
  defaultOgImage,
  generateBreadcrumbSchema,
  generateItemListSchema,
  generateFAQSchema,
  generateCollectionPageSchema,
} from "../../data/seoConfig";

const DEFAULT_CATEGORY = {
  title: "جميع الخدمات",
  description: "تصفح جميع الخدمات المتاحة",
  icon: "FaLayerGroup",
};

const CATEGORY_TITLE_BY_ID = Object.fromEntries(
  categories.map((c) => [c.id, c.title]),
);

const CategoryPage = () => {
  const { categoryId } = useParams();
  const [categoryError, setCategoryError] = useState(false);
  const [sortBy, setSortBy] = useState("fair-rotation");

  const category = useMemo(() => {
    return categories.find((c) => c.id === categoryId) || DEFAULT_CATEGORY;
  }, [categoryId]);

  const seoInfo = useMemo(() => {
    return (
      categorySeoData[categoryId] || {
        title: `خدمات ${category.title} | إنالة`,
        h1: category.title,
        keywords: `خدمات ${category.title}, ${defaultKeywords}`,
        description: `تبحث عن خبراء في ${category.title}؟ تصفح الخدمات المتاحة عبر منصة إنالة.`,
        intro: category.description,
        faqs: [],
        relatedCategoryIds: [],
      }
    );
  }, [categoryId, category.title, category.description]);

  const categoryBreadcrumbs = useMemo(() => {
    return [
      { name: "الرئيسية", url: "/" },
      { name: "التصنيفات", url: "/categories" },
      { name: seoInfo.h1 || category.title, url: `/category/${categoryId}` },
    ];
  }, [seoInfo.h1, category.title, categoryId]);

  const categoryBreadcrumbSchema = useMemo(
    () => generateBreadcrumbSchema(categoryBreadcrumbs),
    [categoryBreadcrumbs],
  );

  const loadMoreButtonText = useMemo(() => {
    if (!category?.title || category.title === "جميع الخدمات" || category.id === "all-services") {
      return "عرض المزيد من الخدمات";
    }
    const title = category.title.trim();
    if (title.startsWith("الخدمات ") || title.startsWith("خدمات ")) {
      return `عرض المزيد من ${title}`;
    }
    return `عرض المزيد من خدمات ${title}`;
  }, [category]);

  const {
    services,
    loading,
    loadingMore,
    hasMore,
    totalCount,
    ownersMap: hookOwnersMap,
    loadMore,
  } = useServices(categoryId, category.title, false, 12, sortBy);

  const fetchedOwnersMap = useOwnersForServices(services);
  const ownersMap = useMemo(
    () => ({
      ...hookOwnersMap,
      ...fetchedOwnersMap,
    }),
    [hookOwnersMap, fetchedOwnersMap],
  );

  const itemListSchema = useMemo(() => {
    return generateItemListSchema(
      services,
      seoInfo.h1 || category.title,
      `/category/${categoryId}`,
    );
  }, [services, seoInfo.h1, category.title, categoryId]);

  const faqSchema = useMemo(
    () => generateFAQSchema(seoInfo.faqs),
    [seoInfo.faqs],
  );

  const collectionPageSchema = useMemo(
    () =>
      generateCollectionPageSchema({
        name: seoInfo.h1 || category.title,
        description: seoInfo.description,
        path: `/category/${categoryId}`,
        itemList: itemListSchema,
      }),
    [seoInfo.h1, seoInfo.description, category.title, categoryId, itemListSchema],
  );

  const combinedSchemas = useMemo(() => {
    // ItemList is nested under CollectionPage.mainEntity when present;
    // keep a standalone ItemList only when CollectionPage could not be built.
    return [
      categoryBreadcrumbSchema,
      collectionPageSchema,
      collectionPageSchema ? null : itemListSchema,
      faqSchema,
    ].filter(Boolean);
  }, [
    categoryBreadcrumbSchema,
    collectionPageSchema,
    itemListSchema,
    faqSchema,
  ]);

  const categoryOgImage = useMemo(() => {
    const serviceWithImage = services.find(
      (s) => s.coverImageUrl && s.coverImageUrl.startsWith("http"),
    );
    return serviceWithImage?.coverImageUrl || defaultOgImage;
  }, [services]);

  const relatedLinks = useMemo(() => {
    const ids = seoInfo.relatedCategoryIds || [];
    return ids
      .filter((id) => id && id !== categoryId)
      .map((id) => ({
        id,
        title: CATEGORY_TITLE_BY_ID[id] || categorySeoData[id]?.h1 || id,
      }));
  }, [seoInfo.relatedCategoryIds, categoryId]);

  useEffect(() => {
    if (!categories.some((c) => c.id === categoryId) && categoryId !== "all-services") {
      setCategoryError(true);
    } else {
      setCategoryError(false);
    }
  }, [categoryId]);

  if (categoryError) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
        <SEO
          title="التصنيف غير موجود | منصة إنالة"
          description="التصنيف المطلوب غير متاح على منصة إنالة."
          noIndex={true}
        />
        <h1 className="text-2xl font-bold text-gray-800 mb-4">
          التصنيف غير موجود
        </h1>
        <Link
          to="/categories"
          className="px-6 py-3 bg-main text-white rounded-lg hover:bg-main-muted transition"
        >
          العودة للتصنيفات
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dir-rtl">
      <SEO
        title={seoInfo.title || `خدمات ${category.title} | إنالة`}
        description={seoInfo.description}
        keywords={seoInfo.keywords}
        canonicalUrl={`/category/${categoryId}`}
        ogImage={categoryOgImage}
        ogImageAlt={seoInfo.h1 || category.title}
        noIndex={categoryId === "Other" && !loading && totalCount === 0}
        structuredData={combinedSchemas}
      />
      <CategoryHeader
        category={category}
        h1={seoInfo.h1}
        subtitle={seoInfo.subtitle || category.description}
        breadcrumbs={categoryBreadcrumbs}
        intro={seoInfo.intro}
        options={category.options}
      />

      <main>
        <CategorySortBar
          sortBy={sortBy}
          onSortChange={setSortBy}
          totalCount={totalCount}
        />

        <section className="container mx-auto px-4 md:px-6" aria-labelledby="category-services-heading">
          <h2 id="category-services-heading" className="sr-only">
            الخدمات المتاحة في {seoInfo.h1 || category.title}
          </h2>
          <ServicesList
            services={services}
            loading={loading && services.length === 0}
            loadingMore={loadingMore}
            ownersMap={ownersMap}
          />
        </section>

        {hasMore && services.length > 0 && (
          <div className="container mx-auto px-4 md:px-6 pb-10 flex justify-center">
            <button
              onClick={loadMore}
              disabled={loadingMore}
              className={`
                px-6 sm:px-8 py-3 rounded-xl font-bold text-sm sm:text-base text-white
                transition-all duration-200 shadow-md hover:shadow-lg active:scale-95
                inline-flex items-center justify-center gap-2.5 max-w-full
                ${
                  loadingMore
                    ? "bg-gray-400 cursor-not-allowed"
                    : "bg-main hover:bg-main-muted cursor-pointer"
                }
              `}
            >
              {loadingMore ? (
                <>
                  <svg
                    className="animate-spin h-5 w-5 text-white shrink-0"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    ></circle>
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    ></path>
                  </svg>
                  <span>جاري التحميل...</span>
                </>
              ) : (
                <>
                  <span className="leading-normal">{loadMoreButtonText}</span>
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-4 w-4 sm:h-5 sm:w-5 shrink-0 transition-transform duration-200"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2.5}
                      d="M19 9l-7 7-7-7"
                    />
                  </svg>
                </>
              )}
            </button>
          </div>
        )}

        {seoInfo.guide && (
          <CategoryGuideSection
            categoryTitle={seoInfo.h1 || category.title}
            guide={seoInfo.guide}
          />
        )}

        <BlogRelatedSection
          categoryId={categoryId}
          categoryTitle={seoInfo.h1 || category.title}
        />

        <CategoryFaqs faqs={seoInfo.faqs} />
      </main>

      {relatedLinks.length > 0 ? (
        <nav
          className="container mx-auto px-4 md:px-6 pb-16"
          aria-label="تصنيفات ذات صلة"
        >
          <h2 className="text-lg font-bold text-gray-900 mb-4 text-right">
            تصنيفات ذات صلة
          </h2>
          <ul className="flex flex-wrap gap-3 justify-start">
            {relatedLinks.map((item) => (
              <li key={item.id}>
                <Link
                  to={`/category/${item.id}`}
                  className="inline-block bg-white border border-gray-200 hover:border-main text-gray-800 hover:text-main px-4 py-2 rounded-xl text-sm font-medium transition"
                >
                  {item.title}
                </Link>
              </li>
            ))}
            <li>
              <Link
                to="/missing-services"
                className="inline-block bg-main/5 border border-main/20 text-main px-4 py-2 rounded-xl text-sm font-medium transition hover:bg-main/10"
              >
                طلب خدمة غير متوفرة
              </Link>
            </li>
          </ul>
        </nav>
      ) : null}
    </div>
  );
};

export default CategoryPage;
