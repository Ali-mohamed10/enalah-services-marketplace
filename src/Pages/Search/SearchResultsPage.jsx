import { useState, useMemo, useEffect, useRef } from "react";
import { useSearchParams, Link } from "react-router-dom";
import SEO from "../../Components/SEO/SEO";
import useSearchServices from "../../hooks/useSearchServices";
import useOwnersForServices from "../../hooks/useOwnersForServices";
import ServiceCard from "../Category/ServiceCard";
import SkeletonServiceCard from "../Category/SkeletonServiceCard";
import { categories } from "../../data/serviceData";
import { trackSearch } from "../../utils/analytics";

const SearchRoundedIcon = ({ fontSize = 20, className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width={fontSize} height={fontSize} className={className}>
    <path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0016 9.5 6.5 6.5 0 109.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z" />
  </svg>
);

export default function SearchResultsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get("q") || "";
  const [searchInput, setSearchInput] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState("all");

  const query = searchParams.get("q") || "";
  const trackedQueryRef = useRef(null);

  // Get search results
  const { results, loading, error } = useSearchServices(query);

  // Track GA4 search Key Event
  useEffect(() => {
    if (!loading && query && query.trim() && trackedQueryRef.current !== query.trim()) {
      trackedQueryRef.current = query.trim();
      trackSearch({
        query: query.trim(),
        resultsCount: results?.length || 0,
      });
    }
  }, [query, loading, results]);

  // Batch get owners for performance
  const ownersMap = useOwnersForServices(results);

  // Sync state if URL search query changes
  useEffect(() => {
    setSearchInput(query);
  }, [query]);

  // Handle re-search form submit
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchInput.trim()) {
      setSearchParams({ q: searchInput.trim() });
    }
  };

  // Get unique categories present in the current search results to build dynamic quick filters
  const availableCategories = useMemo(() => {
    if (!results || results.length === 0) return [];
    
    const catTitles = new Set();
    results.forEach((service) => {
      if (service.mainCategory) catTitles.add(service.mainCategory);
      if (service.category) catTitles.add(service.category);
      if (Array.isArray(service.categories)) {
        service.categories.forEach((c) => catTitles.add(c));
      }
    });

    // Map title back to category object or simple text
    return Array.from(catTitles).map((title) => {
      const match = categories.find((c) => c.title === title);
      return {
        id: match ? match.id : title,
        title: title,
      };
    });
  }, [results]);

  // Filter results by selected category chip
  const filteredResults = useMemo(() => {
    if (selectedCategory === "all") return results;
    
    // Find category title
    const categoryObj = categories.find((c) => c.id === selectedCategory);
    const categoryTitle = categoryObj ? categoryObj.title : selectedCategory;

    return results.filter((service) => {
      const mainCat = (service.mainCategory || "").toLowerCase();
      const cat = (service.category || "").toLowerCase();
      const catsList = Array.isArray(service.categories)
        ? service.categories.map((c) => c.toLowerCase())
        : [];
      const target = categoryTitle.toLowerCase();

      return mainCat === target || cat === target || catsList.includes(target);
    });
  }, [results, selectedCategory]);

  return (
    <div className="min-h-screen bg-slate-50/50 pb-16 dir-rtl" style={{ contentVisibility: "auto" }}>
      <SEO
        title={`نتائج البحث عن: ${query || "الخدمات الإدارية"} | منصة إنالة`}
        description={`نتائج البحث عن ${query} على منصة إنالة للخدمات الإدارية والمهنية بالسعودية.`}
        keywords={`بحث ${query}, خدمات ${query}, منصة إنالة, خدمات إدارية`}
        noIndex={true}
      />

      {/* Header Banner */}
      <div className="bg-linear-to-r from-[#558baf]/90 to-[#0e3359]/90 text-white py-12 md:py-16 px-4 text-center shadow-xs">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-2xl md:text-4xl font-bold mb-4">
            نتائج البحث عن: <span className="text-accent">"{query}"</span>
          </h1>
          <p className="text-sm md:text-base text-slate-100/90 mb-8 max-w-lg mx-auto leading-relaxed">
            تصفح الخدمات الإدارية والمالية والتقنية المتاحة المتوافقة مع متطلباتك.
          </p>

          {/* Search bar inside page */}
          <form onSubmit={handleSearchSubmit} className="flex max-w-xl mx-auto gap-2 bg-white/10 p-2 rounded-full backdrop-blur-xs border border-white/20">
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="ابحث مجدداً..."
              className="flex-1 px-4 py-2.5 bg-white text-slate-800 rounded-full focus:outline-hidden font-medium text-sm md:text-base placeholder-slate-400 shadow-inner"
            />
            <button
              type="submit"
              className="px-6 py-2.5 bg-accent hover:bg-accent-muted text-slate-900 font-bold rounded-full transition shadow-md active:scale-95 text-sm md:text-base cursor-pointer shrink-0"
            >
              بحث
            </button>
          </form>
        </div>
      </div>

      <div className="container mx-auto px-4 md:px-6 py-8">
        {/* Error State */}
        {error && (
          <div className="max-w-md mx-auto text-center py-12 bg-white rounded-2xl border border-red-100 shadow-xs p-6">
            <div className="text-5xl mb-4">⚠️</div>
            <h3 className="text-lg font-bold text-red-600 mb-2">حدث خطأ أثناء البحث</h3>
            <p className="text-slate-500 text-sm mb-6">لم نتمكن من إكمال عملية البحث حالياً. يرجى المحاولة لاحقاً.</p>
            <Link to="/" className="px-6 py-2.5 bg-main text-white rounded-full font-bold text-sm shadow-md hover:bg-main-muted transition">
              العودة للرئيسية
            </Link>
          </div>
        )}

        {/* Content Section */}
        {!error && (
          <>
            {/* Category Filter Chips */}
            {!loading && results.length > 0 && availableCategories.length > 0 && (
              <div className="mb-8 overflow-x-auto pb-3 scrollbar-none flex gap-2 items-center">
                <span className="text-xs font-bold text-slate-400 shrink-0 ml-2">تصفية حسب:</span>
                
                <button
                  onClick={() => setSelectedCategory("all")}
                  className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all border shrink-0 cursor-pointer ${
                    selectedCategory === "all"
                      ? "bg-main text-white border-main shadow-xs"
                      : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  الكل ({results.length})
                </button>

                {availableCategories.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all border shrink-0 cursor-pointer ${
                      selectedCategory === cat.id
                        ? "bg-main text-white border-main shadow-xs"
                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    {cat.title}
                  </button>
                ))}
              </div>
            )}

            {/* Grid & List */}
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                  <SkeletonServiceCard key={i} />
                ))}
              </div>
            ) : filteredResults.length > 0 ? (
              <div>
                <div className="text-sm text-slate-500 font-medium mb-4">
                  تم العثور على {filteredResults.length} خدمة مطابقة
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 animate-fade-in">
                  {filteredResults.map((service, index) => {
                    const ownerData = ownersMap[service.userId] || null;
                    return (
                      <ServiceCard
                        key={service.id}
                        service={service}
                        ownerData={ownerData}
                        priority={index < 4}
                      />
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="text-center py-12 md:py-16 bg-white rounded-2xl border border-slate-100 shadow-sm max-w-xl mx-auto px-6">
                <div className="w-16 h-16 bg-amber-50 rounded-2xl flex items-center justify-center text-3xl mx-auto mb-4 border border-amber-100">
                  🔍
                </div>
                <h3 className="text-xl font-bold text-slate-800 mb-2">
                  لم نجد نتائج مطابقة لـ "{query}"
                </h3>
                <p className="text-slate-500 text-sm max-w-md mx-auto leading-relaxed mb-6">
                  لم تجد الخدمة التي تبحث عنها؟ يمكنك الانتقال مباشرة ونشر طلب مخصص بالمواصفات التي تحتاجها لتصلك عروض فورية وتنافسية من الخبراء والمستقلين بضمان إنالة.
                </p>

                <div className="flex flex-col sm:flex-row justify-center items-center gap-3 mb-6">
                  <Link
                    to={`/missing-services${query ? `?q=${encodeURIComponent(query)}` : ""}`}
                    className="w-full sm:w-auto px-6 py-3 bg-main hover:bg-main-muted text-white font-bold rounded-xl text-sm transition shadow-md hover:shadow-lg flex items-center justify-center gap-2 cursor-pointer active:scale-95"
                  >
                    <span>✨ طلب خدمة غير متوفرة</span>
                  </Link>
                  <Link
                    to="/categories"
                    className="w-full sm:w-auto px-6 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-sm transition text-center"
                  >
                    تصفح التصنيفات
                  </Link>
                </div>
                <Link
                  to="/"
                  className="text-xs text-slate-400 hover:text-slate-600 font-medium transition inline-block"
                >
                  العودة للصفحة الرئيسية
                </Link>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
