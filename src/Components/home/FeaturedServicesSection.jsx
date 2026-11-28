import { useState, useEffect, useMemo, useCallback, memo } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../../lib/supabaseClient";
import useServices from "../../hooks/useServices";
import useOwnersForServices from "../../hooks/useOwnersForServices";
import ServiceCard from "../../Pages/Category/ServiceCard";
import SkeletonServiceCard from "../../Pages/Category/SkeletonServiceCard";

// Interactive category filter tabs matching Figma Node 1:374
const FILTER_TABS = [
  { key: "all", label: "الكل", categoryId: "all-services", title: "جميع الخدمات" },
  { key: "finance", label: "مالية ومحاسبة", categoryId: "finance-accounting", title: "المالية والمحاسبة" },
  { key: "hr", label: "موارد بشرية", categoryId: "hr-services", title: "الموارد البشرية / شؤون الموظفين" },
  { key: "legal", label: "حوكمة وقانون", categoryId: "legal-governance", title: "الحوكمة والخدمات القانونية" },
  { key: "admin", label: "إدارية وتنظيمية", categoryId: "admin-services", title: "الخدمات الإدارية والتنظيمية" },
  { key: "marketing", label: "تسويق رقمي", categoryId: "marketing-media", title: "التسويق والإعلام" },
];

// ── Multi-level cache for reviewed services (memory + sessionStorage) ──
const CACHE_KEY = "featured_reviewed_services_v3";
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

let memoryCache = null;

// Read from sessionStorage on first load (instant paint)
const getInitialCache = () => {
  if (memoryCache && memoryCache.length >= 4) return memoryCache;
  try {
    const stored = sessionStorage.getItem(CACHE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (
        parsed?.services?.length >= 4 &&
        Date.now() - parsed.timestamp < CACHE_TTL
      ) {
        memoryCache = parsed.services;
        return memoryCache;
      }
    }
  } catch {
    /* ignore */
  }
  return null;
};

const persistCache = (services) => {
  memoryCache = services;
  try {
    sessionStorage.setItem(
      CACHE_KEY,
      JSON.stringify({
        services,
        timestamp: Date.now(),
      }),
    );
  } catch {
    /* ignore quota errors */
  }
};

/**
 * FeaturedServicesSection — High-Conversion Section
 * "الكل" tab: Shows services from top-reviewed sellers (totalReviews > 0)
 * Guaranteed 4 balanced cards across all columns.
 * Category tabs: Uses useServices hook with multi-level cache.
 */
const FeaturedServicesSection = memo(() => {
  const [selectedTabKey, setSelectedTabKey] = useState("all");
  const [reviewedServices, setReviewedServices] = useState(() => getInitialCache() || []);
  const [reviewedLoading, setReviewedLoading] = useState(() => !getInitialCache());

  const currentTab = FILTER_TABS.find((t) => t.key === selectedTabKey) || FILTER_TABS[0];

  // ── 1. Fetch reviewed sellers & their services for "الكل" tab ──
  useEffect(() => {
    // Skip if memory cache is still valid with 4 items
    if (memoryCache && memoryCache.length >= 4) {
      setReviewedServices(memoryCache);
      setReviewedLoading(false);
      return;
    }

    let isMounted = true;
    const fetchTopReviewedServices = async () => {
      try {
        setReviewedLoading(true);

        // Step A: Find sellers with real reviews directly via Supabase JSONB filter
        const { data: sellers, error: sellersErr } = await supabase
          .from("profiles")
          .select("id, seller_stats")
          .not("seller_stats", "is", null)
          .gt("seller_stats->totalReviews", 0)
          .limit(10);
        if (sellersErr) throw sellersErr;

        const reviewedUserIds = (sellers || []).map((p) => p.id);

        let result = [];
        const pickedSellerIds = new Set();

        // Step B: Query published services for reviewed sellers
        if (reviewedUserIds.length > 0) {
          const { data: servicesRows, error: servicesErr } = await supabase
            .from("services")
            .select("*")
            .in("user_id", reviewedUserIds)
            .eq("status", "published")
            .limit(25);
          if (servicesErr) throw servicesErr;

          // Pick 1 distinct service per seller for variety
          for (const row of servicesRows || []) {
            if (!pickedSellerIds.has(row.user_id)) {
              pickedSellerIds.add(row.user_id);
              result.push({
                id: row.id,
                userId: row.user_id,
                username: row.username,
                title: row.title,
                description: row.description,
                price: row.price,
                priceNumber: row.price_number != null ? Number(row.price_number) : null,
                coverImageUrl: row.cover_image_url || "",
                coverImageBase64: "",
                status: row.status,
                mainCategory: row.main_category,
                category: row.category,
                categories: row.categories || [],
                deliveryTime: row.delivery_time,
                viewsCount: Number(row.views_count || 0),
                createdAt: row.created_at,
                updatedAt: row.updated_at,
              });
              if (result.length >= 4) break;
            }
          }
        }

        // Step C: Fallback / Fill up to 4 cards if fewer than 4 reviewed services exist
        if (result.length < 4) {
          const existingIds = new Set(result.map((s) => s.id));
          const { data: fallbackRows, error: fallbackErr } = await supabase
            .from("services")
            .select("*")
            .eq("status", "published")
            .order("created_at", { ascending: false })
            .limit(8);

          if (!fallbackErr && fallbackRows) {
            for (const row of fallbackRows) {
              if (!existingIds.has(row.id)) {
                existingIds.add(row.id);
                result.push({
                  id: row.id,
                  userId: row.user_id,
                  username: row.username,
                  title: row.title,
                  description: row.description,
                  price: row.price,
                  priceNumber: row.price_number != null ? Number(row.price_number) : null,
                  coverImageUrl: row.cover_image_url || "",
                  coverImageBase64: "",
                  status: row.status,
                  mainCategory: row.main_category,
                  category: row.category,
                  categories: row.categories || [],
                  deliveryTime: row.delivery_time,
                  viewsCount: Number(row.views_count || 0),
                  createdAt: row.created_at,
                  updatedAt: row.updated_at,
                });
                if (result.length >= 4) break;
              }
            }
          }
        }

        if (!isMounted) return;

        persistCache(result);
        setReviewedServices(result);
      } catch (err) {
        console.error("Error fetching top reviewed services:", err);
      } finally {
        if (isMounted) setReviewedLoading(false);
      }
    };

    fetchTopReviewedServices();
    return () => {
      isMounted = false;
    };
  }, []);

  // ── 2. Fetch category services when a specific tab is selected ──
  const { services: categoryServices, loading: categoryLoading } = useServices(
    selectedTabKey === "all" ? null : currentTab.categoryId,
    currentTab.title,
    false,
    4
  );

  // Active services based on current tab
  const activeServices = useMemo(() => {
    if (selectedTabKey === "all") return reviewedServices;
    return (categoryServices || []).slice(0, 4);
  }, [selectedTabKey, reviewedServices, categoryServices]);

  const isLoading = selectedTabKey === "all" ? reviewedLoading : categoryLoading;

  // Batch-fetch seller data with zero N+1 queries
  const ownersMap = useOwnersForServices(activeServices);

  const handleTabClick = useCallback((key) => {
    setSelectedTabKey(key);
  }, []);

  return (
    <section
      id="featured-services"
      dir="rtl"
      className="py-16 sm:py-20 lg:py-24 bg-white border-t border-slate-100 relative"
      aria-label="خدمات مهنية جاهزة للتنفيذ بضمان الجودة"
    >
      <div className="container max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* ── 1. Section Header ── */}
        <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-12">
          {/* Top Pill Tag */}
          <div className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full badge-steel-blue-light font-semibold text-xs sm:text-sm mb-4 transition-transform duration-200 hover:scale-105">
            <span role="img" aria-label="نجمة">⭐</span>
            <span>خدمات مختارة وموثوقة</span>
          </div>

          {/* Heading (H2) */}
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-[#0e3359] leading-tight mb-3 tracking-tight">
            خدمات مهنية جاهزة للتنفيذ بضمان الجودة
          </h2>

          {/* Subtitle */}
          <p className="text-sm sm:text-base md:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed font-normal">
            تصفح باقة من أفضل الخدمات الأكثر طلباً وتقييماً من قبل خبراء ومستقلين معتمدين في المملكة.
          </p>
        </div>

        {/* ── 2. Category Filter Pills ── */}
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-2.5 mb-10 sm:mb-12">
          {FILTER_TABS.map((tab) => {
            const isActive = selectedTabKey === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => handleTabClick(tab.key)}
                className={`px-4 sm:px-5 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all duration-200 cursor-pointer active:scale-95 ${
                  isActive
                    ? "bg-[#285570] text-white shadow-md shadow-[#285570]/20"
                    : "bg-white text-slate-600 border border-slate-200 hover:border-[#346888] hover:text-[#346888]"
                }`}
                aria-pressed={isActive}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* ── 3. Services Grid ── */}
        {isLoading && activeServices.length === 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <SkeletonServiceCard key={i} />
            ))}
          </div>
        ) : activeServices.length === 0 ? (
          <div className="text-center py-16 bg-slate-50 rounded-2xl border border-dashed border-slate-200 p-8">
            <div className="text-4xl mb-3">💼</div>
            <h3 className="text-lg font-bold text-slate-700 mb-1">
              لا توجد خدمات متاحة حالياً في قسم {currentTab.label}
            </h3>
            <p className="text-base text-slate-600 mb-4">
              يمكنك استعراض باقي الأقسام أو تقديم طلبك لمجتمع الخبراء.
            </p>
            <Link
              to="/category/all-services"
              className="inline-flex px-6 py-2 rounded-full bg-[#285570] text-white text-xs font-bold hover:bg-[#1f4358] transition-colors"
            >
              استعراض كافة الخدمات
            </Link>
          </div>
        ) : (
          <div
            className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6"
            style={{ contentVisibility: "auto", containIntrinsicSize: "auto 440px" }}
          >
            {activeServices.map((service, index) => {
              const ownerData = ownersMap?.[service.userId] || null;
              return (
                <div
                  key={service.id}
                  className="h-full transition-transform duration-300 hover:-translate-y-1"
                  style={{
                    animation: `fadeUp 0.4s ease-out ${index * 0.05}s both`,
                  }}
                >
                  <ServiceCard
                    service={service}
                    ownerData={ownerData}
                    priority={index < 4}
                  />
                </div>
              );
            })}
          </div>
        )}

        {/* ── 4. Bottom CTA Button ── */}
        <div className="mt-12 sm:mt-14 text-center">
          <Link
            to="/category/all-services"
            className="inline-flex items-center justify-center px-8 sm:px-10 py-3.5 sm:py-4 rounded-full bg-[#285570] hover:bg-[#1f4358] text-white font-bold text-xs sm:text-base shadow-md transition-all duration-200 cursor-pointer active:scale-95"
            aria-label="تصفح كافة الخدمات المعروضة"
          >
            تصفح كافة الخدمات المعروضة (+500 خدمة)
          </Link>
        </div>

      </div>
    </section>
  );
});

FeaturedServicesSection.displayName = "FeaturedServicesSection";
export default FeaturedServicesSection;
