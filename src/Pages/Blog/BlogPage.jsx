import { useState, useMemo } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { FaSearch, FaBookOpen, FaFilter, FaArrowLeft, FaClock, FaCalendarAlt } from "react-icons/fa";
import { getAllArticles, BLOG_PILLARS } from "../../data/blog/blogArticles";
import BlogCard from "../../Components/Blog/BlogCard";
import SEO from "../../Components/SEO/SEO";
import Breadcrumbs from "../../Components/SEO/Breadcrumbs";
import {
  generateBreadcrumbSchema,
  generateCollectionPageSchema,
} from "../../data/seoConfig";

const BlogPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTopic = searchParams.get("topic") || "all";
  const [searchQuery, setSearchQuery] = useState("");

  // Breadcrumbs
  const breadcrumbsList = useMemo(() => [
    { name: "الرئيسية", url: "/" },
    { name: "المدونة", url: "/blog" },
  ], []);

  const breadcrumbSchema = useMemo(
    () => generateBreadcrumbSchema(breadcrumbsList),
    [breadcrumbsList],
  );

  const collectionSchema = useMemo(() => {
    return generateCollectionPageSchema({
      name: "مدونة إنالة | مقالات وأدلة الخدمات الإدارية والمهنية",
      description:
        "مقالات وأدلة عملية وإجابات متخصصة للشركات والمنشآت السعودية في مجالات الخدمات الإدارية، الموارد البشرية، المحاسبة، والحوكمة.",
      path: "/blog",
    });
  }, []);

  const allArticles = useMemo(() => getAllArticles(), []);

  // Filter by topic and search term
  const filteredArticles = useMemo(() => {
    return allArticles.filter((article) => {
      const matchesTopic =
        activeTopic === "all" || article.pillarId === activeTopic;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        article.title.toLowerCase().includes(q) ||
        article.summary.toLowerCase().includes(q) ||
        article.targetQuery.toLowerCase().includes(q);
      return matchesTopic && matchesSearch;
    });
  }, [allArticles, activeTopic, searchQuery]);

  const handleTopicChange = (topicId) => {
    if (topicId === "all") {
      searchParams.delete("topic");
      setSearchParams(searchParams);
    } else {
      setSearchParams({ topic: topicId });
    }
  };

  const featuredArticle = allArticles[0];

  return (
    <div className="min-h-screen bg-slate-50/60 pb-16">
      <SEO
        title="مدونة إنالة | مقالات وأدلة في الخدمات الإدارية والمهنية"
        description="دليل ومقالات متخصصة لأصحاب المنشآت ورواد الأعمال في السعودية: إسناد إداري، موارد بشرية، محاسبة، عقود تجارية، ومعاملات إلكترونية بضمان مالي."
        canonicalUrl="/blog"
        structuredData={[breadcrumbSchema, collectionSchema]}
      />

      {/* Header & Hero Section */}
      <header className="bg-gradient-to-b from-[#0e3359] via-[#1c4870] to-[#255780] text-white py-12 sm:py-16 px-4">
        <div className="container mx-auto max-w-5xl text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-white/90 text-xs font-semibold mb-4 backdrop-blur-xs border border-white/15">
            <FaBookOpen className="w-3 h-3 text-amber-300" />
            <span>مركز المعرفة الإدارية والمهنية</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight mb-4 leading-tight">
            مدونة إنالة للأعمال والخدمات الإدارية
          </h1>
          <p className="text-sm sm:text-base text-slate-200 max-w-2xl mx-auto leading-relaxed mb-8">
            أدلة عملية، مقارنات تشغيلية، وإجابات نظامية مبنية على واقع السوق السعودي
            لمساعدة أصحاب المنشآت ورواد الأعمال على اتخاذ القرارات الصحيحة.
          </p>

          {/* Search bar */}
          <div className="relative max-w-xl mx-auto">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث عن استشارة أو موضوع (مثال: دراسة جدوى، عقود، قوى)..."
              className="w-full pl-4 pr-11 py-3 sm:py-3.5 rounded-xl bg-white text-slate-900 placeholder:text-slate-400 text-sm font-medium shadow-lg focus:outline-hidden focus:ring-2 focus:ring-[#558baf]"
              aria-label="البحث في مقالات المدونة"
            />
            <div className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
              <FaSearch className="w-4 h-4" />
            </div>
          </div>
        </div>
      </header>

      {/* Breadcrumbs */}
      <div className="container mx-auto max-w-6xl px-4 py-4">
        <Breadcrumbs items={breadcrumbsList} />
      </div>

      <main className="container mx-auto max-w-6xl px-4">
        {/* Topic filter pills */}
        <div className="my-6">
          <div className="flex items-center gap-2 mb-3 text-xs font-bold text-slate-600">
            <FaFilter className="w-3 h-3" />
            <span>تصفية حسب المحور الموضوعي:</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {BLOG_PILLARS.map((pillar) => {
              const isActive = activeTopic === pillar.id;
              return (
                <button
                  key={pillar.id}
                  onClick={() => handleTopicChange(pillar.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-150 cursor-pointer ${
                    isActive
                      ? "bg-[#346888] text-white shadow-xs"
                      : "bg-white text-slate-700 hover:bg-slate-100 border border-slate-200"
                  }`}
                >
                  {pillar.title}
                </button>
              );
            })}
          </div>
        </div>

        {/* Featured article (only when on "all" and no search query) */}
        {activeTopic === "all" && !searchQuery && featuredArticle && (
          <section className="mb-10" aria-label="المقال المميز">
            <div className="bg-gradient-to-r from-slate-900 to-[#1c4870] rounded-3xl text-white p-6 sm:p-10 shadow-lg border border-slate-800 flex flex-col md:flex-row gap-6 md:gap-10 items-center justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-3">
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-400/20 text-amber-300 border border-amber-400/30">
                    مقال مميز
                  </span>
                  <span className="text-xs text-slate-300">
                    {featuredArticle.pillarName}
                  </span>
                </div>
                <h2 className="text-xl sm:text-3xl font-extrabold leading-snug mb-3 hover:text-[#9bc0dc] transition-colors">
                  <Link to={`/blog/${featuredArticle.slug}`}>
                    {featuredArticle.title}
                  </Link>
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed line-clamp-3 mb-6">
                  {featuredArticle.summary}
                </p>
                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300 mb-6">
                  <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                    <FaClock className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    <span className="whitespace-nowrap">{featuredArticle.readingTime}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                    <FaCalendarAlt className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    <span className="whitespace-nowrap">{featuredArticle.publishedAt}</span>
                  </span>
                </div>
                <Link
                  to={`/blog/${featuredArticle.slug}`}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-[#0e3359] font-bold text-xs sm:text-sm hover:bg-slate-100 transition-all duration-150 active:scale-95"
                >
                  <span>قراءة الدليل كاملاً</span>
                  <FaArrowLeft className="w-3 h-3" />
                </Link>
              </div>
            </div>
          </section>
        )}

        {/* Articles Grid */}
        <section aria-label="قائمة مقالات المدونة">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg sm:text-xl font-bold text-slate-900">
              {activeTopic === "all"
                ? "أحدث المقالات والأدلة الإدارية"
                : `مقالات: ${BLOG_PILLARS.find((p) => p.id === activeTopic)?.title || ""}`}
            </h2>
            <span className="text-xs text-slate-500 font-medium">
              ({filteredArticles.length} مقال)
            </span>
          </div>

          {filteredArticles.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-2xl border border-slate-200 p-8">
              <FaBookOpen className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <h3 className="text-base font-bold text-slate-800 mb-1">
                لم يتم العثور على مقالات تطابق بحثك
              </h3>
              <p className="text-xs text-slate-500 mb-4">
                جرب تغيير كلمة البحث أو اختيار محور آخر من المحاور المتاحة أعلاه.
              </p>
              <button
                onClick={() => {
                  setSearchQuery("");
                  handleTopicChange("all");
                }}
                className="px-4 py-2 rounded-xl bg-[#346888] text-white text-xs font-bold hover:bg-[#214358] transition-colors"
              >
                عرض كل المقالات
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredArticles.map((article) => (
                <BlogCard key={article.id} article={article} />
              ))}
            </div>
          )}
        </section>

        {/* Bottom CTA Box */}
        <section className="mt-16 bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 text-center">
          <h3 className="text-lg font-bold text-slate-900 mb-2">
            هل تبحث عن إنجاز خدمة إدارية محددة لمنشأتك؟
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 max-w-xl mx-auto mb-6">
            منصة إنالة توفر لك مستقلين ومستشارين موثوقين بضمان مالي كامل، فواتير ضريبية رسمية، وإمكانية الدفع الآجل للمنظمات.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/category/all-services"
              className="px-5 py-2.5 rounded-xl bg-[#346888] hover:bg-[#214358] text-white text-xs sm:text-sm font-bold transition-all"
            >
              تصفح سوق الخدمات
            </Link>
            <Link
              to="/missing-services"
              className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs sm:text-sm font-bold transition-all"
            >
              اطلب خدمة غير موجودة
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
};

export default BlogPage;
