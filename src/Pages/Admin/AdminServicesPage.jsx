import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { isAdmin } from "../../utils/adminUtils";
import { supabase } from "../../lib/supabaseClient";
import ServiceCard from "../Category/ServiceCard";
import { HiShoppingBag, HiSearch, HiFilter, HiXCircle } from "react-icons/hi";
import useServices from "../../hooks/useServices";
import useOwnersForServices from "../../hooks/useOwnersForServices";
import useSearchServices from "../../hooks/useSearchServices";

const ServiceCardSkeleton = () => (
  <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 animate-pulse">
    <div className="w-full h-48 bg-gray-200 rounded-xl mb-4" />
    <div className="h-4 bg-gray-200 rounded w-3/4 mb-2" />
    <div className="h-3 bg-gray-200 rounded w-1/2 mb-4" />
    <div className="flex justify-between items-center">
      <div className="h-4 bg-gray-200 rounded w-1/4" />
      <div className="h-8 bg-gray-200 rounded-lg w-1/3" />
    </div>
  </div>
);

const AdminServicesPage = ({
  selectionMode = false,
  onServiceSelect = null,
}) => {
  const { user, userData, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");
  const [categories, setCategories] = useState([]);
  const [isCleaning, setIsCleaning] = useState(false);
  const [showCleanupModal, setShowCleanupModal] = useState(false);

  // Check admin access (skip in selectionMode - parent handles auth)
  useEffect(() => {
    if (selectionMode) return;
    if (!authLoading) {
      if (!user) {
        navigate("/auth/signin");
        return;
      }

      if (!isAdmin(userData)) {
        navigate("/");
        return;
      }
    }
  }, [user, userData, authLoading, selectionMode, navigate]);

  // Use the centralized useServices hook in admin mode
  const {
    services,
    loading,
    loadingMore: isMoreLoading,
    hasMore,
    loadMore: handleLoadMore,
    mutateServices,
  } = useServices("admin", null, true, 12);

  // Centralized search hook for fast global search
  const { results: searchResults, loading: searchLoading } =
    useSearchServices(searchTerm);

  const activeServices = useMemo(() => {
    return searchTerm ? searchResults : services;
  }, [searchTerm, searchResults, services]);

  // Batch-fetch all owners for active services
  const ownersMap = useOwnersForServices(activeServices);

  // Extract unique categories from loaded services
  useEffect(() => {
    if (services.length > 0) {
      const uniqueCategories = [
        ...new Set(services.map((service) => service.category).filter(Boolean)),
      ];
      setCategories(uniqueCategories);
    }
  }, [services]);

  // Filter services using useMemo for performance instead of state+useEffect
  const filteredServices = useMemo(() => {
    let filtered = activeServices;

    // Filter by category
    if (filterCategory !== "all") {
      filtered = filtered.filter(
        (service) => service.category === filterCategory,
      );
    }

    return filtered;
  }, [activeServices, filterCategory]);

  const isGridLoading = searchTerm ? searchLoading : loading;

  // Handle cleaning orphan services
  const handleCleanupOrphans = async () => {
    setIsCleaning(true);
    try {
      const userIds = [...new Set(services.map((s) => s.userId).filter(Boolean))];

      const { data: existingProfiles, error: profErr } = await supabase
        .from("profiles")
        .select("id")
        .in("id", userIds);

      if (profErr) throw profErr;

      const existingUserSet = new Set((existingProfiles || []).map((p) => p.id));
      const orphanIds = [];

      for (const service of services) {
        if (!service.userId || !existingUserSet.has(service.userId)) {
          orphanIds.push(service.id);
        }
      }

      if (orphanIds.length === 0) {
        alert("لا توجد خدمات لمستخدمين محذوفين في القائمة الحالية.");
        setIsCleaning(false);
        setShowCleanupModal(false);
        return;
      }

      // Delete orphans from Supabase services table
      const { error: delErr } = await supabase
        .from("services")
        .delete()
        .in("id", orphanIds);

      if (delErr) throw delErr;

      // Update state in hook and cache using mutateServices
      mutateServices((prev) => prev.filter((s) => !orphanIds.includes(s.id)));

      alert(`تم حذف ${orphanIds.length} خدمة لمستخدمين غير موجودين.`);
    } catch (err) {
      console.error("Error cleaning orphans:", err);
      alert("حدث خطأ أثناء تنظيف الخدمات.");
    } finally {
      setIsCleaning(false);
      setShowCleanupModal(false);
    }
  };

  // Show full page loading only when authenticating
  if (authLoading) {
    return (
      <div className="min-h-screen bg-linear-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-main mx-auto mb-4"></div>
          <p className="text-gray-600 text-lg">جاري تحميل بيانات الخدمات...</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={
        selectionMode
          ? ""
          : "min-h-screen bg-linear-to-br from-gray-50 to-gray-100"
      }
    >
      {/* Header - hidden in selectionMode */}
      {!selectionMode && (
        <div className="bg-white shadow-sm border-b border-gray-200 animate-fade-down">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-gray-900">
                  جميع الخدمات
                </h1>
                <p className="text-gray-600 mt-1">
                  إجمالي {filteredServices.length} خدمة
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <p className="text-sm font-medium text-gray-900">
                    {userData?.fullName}
                  </p>
                  <p className="text-xs text-gray-500">مدير النظام</p>
                </div>
                {(userData?.profileImageUrl ||
                  userData?.profileImageBase64) && (
                  <img
                    src={
                      userData.profileImageUrl || userData.profileImageBase64
                    }
                    alt="Admin"
                    loading="lazy"
                    className="w-12 h-12 rounded-full border-2 border-blue-500"
                  />
                )}
              </div>
            </div>

            {/* Cleanup Action */}
            <div className="mt-4 flex justify-end">
              <button
                onClick={() => setShowCleanupModal(true)}
                className="px-4 py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors text-sm font-bold flex items-center gap-2 border border-red-100"
              >
                <HiXCircle className="w-5 h-5" />
                تنظيف خدمات المستخدمين المحذوفين
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
          <div className="flex flex-col md:flex-row gap-4">
            {/* Search */}
            <div className="flex-1">
              <div className="relative">
                <HiSearch className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  placeholder="البحث بالاسم أو الوصف..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pr-10 pl-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                />
              </div>
            </div>

            {/* Category Filter */}
            <div className="md:w-64">
              <div className="relative">
                <HiFilter className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <select
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                  className="w-full pr-10 pl-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none appearance-none"
                >
                  <option value="all">جميع الفئات</option>
                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Services Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8">
        {isGridLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <ServiceCardSkeleton key={i} />
            ))}
          </div>
        ) : filteredServices.length === 0 ? (
          <div className="text-center py-12">
            <HiShoppingBag className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 text-lg">لا توجد خدمات مطابقة للبحث</p>
          </div>
        ) : (
          <div className="space-y-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {filteredServices.map((service, index) => (
                <div
                  key={service.id}
                  className="animate-fade-up"
                  style={{ animationDelay: `${(index % 12) * 0.05}s` }}
                >
                  {selectionMode ? (
                    <div
                      className="relative cursor-pointer group"
                      onClick={() =>
                        onServiceSelect && onServiceSelect(service)
                      }
                    >
                      <ServiceCard
                        service={service}
                        ownerData={ownersMap[service.userId] || null}
                      />
                      <div className="absolute inset-0 bg-main/0 group-hover:bg-main/10 rounded-2xl transition-colors flex items-end justify-center pb-4 opacity-0 group-hover:opacity-100">
                        <span className="px-4 py-2 bg-main text-white rounded-lg text-sm font-bold shadow-lg shadow-main/20">
                          اختيار هذه الخدمة
                        </span>
                      </div>
                    </div>
                  ) : (
                    <ServiceCard
                      service={service}
                      ownerData={ownersMap[service.userId] || null}
                    />
                  )}
                </div>
              ))}
            </div>

            {/* Pagination / Load More */}
            {hasMore && !searchTerm && filterCategory === "all" && (
              <div className="flex justify-center pb-8 border-t border-gray-100 pt-8">
                <button
                  onClick={handleLoadMore}
                  disabled={isMoreLoading}
                  className="px-8 py-3 bg-white border border-gray-200 text-gray-600 rounded-xl hover:bg-gray-50 transition-all shadow-sm font-bold flex items-center gap-3 disabled:opacity-50"
                >
                  {isMoreLoading ? (
                    <div className="w-5 h-5 border-3 border-main border-t-transparent rounded-full animate-spin"></div>
                  ) : null}
                  {isMoreLoading
                    ? "جاري التحميل..."
                    : "تحميل المزيد من الخدمات"}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Cleanup Confirmation Modal - hidden in selectionMode */}
      {!selectionMode && showCleanupModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 animate-modal-in">
            <h3 className="text-xl font-bold text-gray-900 mb-2 text-center">
              تأكيد التنظيف
            </h3>
            <p className="text-gray-600 mb-6 text-center">
              سيتم فحص الخدمات المعروضة حالياً وحذف أي خدمة تعود لمستخدم غير
              موجود في النظام. هل تريد الاستمرار؟
            </p>
            <div className="flex gap-3">
              <button
                disabled={isCleaning}
                onClick={() => setShowCleanupModal(false)}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
              >
                إلغاء
              </button>
              <button
                disabled={isCleaning}
                onClick={handleCleanupOrphans}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isCleaning ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    جاري التنظيف...
                  </>
                ) : (
                  "بدء التنظيف"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminServicesPage;
