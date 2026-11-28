import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FavoriteBorder,
  Warning,
  CheckCircle,
  SearchOff,
} from "@mui/icons-material";
import { useAuth } from "../../context/AuthContext";
import {
  getUserFavorites,
  toggleFavoriteService,
} from "../../services/firebaseService";
import FavoriteCard from "../../Components/Favorites/FavoriteCard";
import useOwnersForServices from "../../hooks/useOwnersForServices";
import SEO from "../../Components/SEO/SEO";

const FavoritesPage = () => {
  const { user, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  // Batch-fetch owners for all favorite services
  const ownersMap = useOwnersForServices(favorites);

  // 1. Auth Check & Data Fetching
  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      navigate("/auth/signin");
      return;
    }

    const fetchFavorites = async () => {
      try {
        setLoading(true);
        const data = await getUserFavorites(user.uid);
        setFavorites(data);
      } catch (error) {
        console.error("Error fetching favorites:", error);
        setToast({ message: "حدث خطأ أثناء تحميل المفضلة", type: "error" });
      } finally {
        setLoading(false);
      }
    };

    fetchFavorites();
  }, [user, authLoading, navigate]);

  // 2. Remove Handler
  const handleRemove = async (serviceId) => {
    try {
      // Optimistic update
      setFavorites((prev) => prev.filter((s) => s.id !== serviceId));

      await toggleFavoriteService(user.uid, serviceId, true); // true = currently favorite -> remove

      setToast({ message: "تمت إزالة الخدمة من المفضلة", type: "success" });
      setTimeout(() => setToast(null), 3000);
    } catch (error) {
      console.error("Error removing favorite:", error);
      setToast({ message: "فشل حذف الخدمة", type: "error" });
      // Revert optimistic update (reload or just warn)
    }
  };

  // 3. Loading Skeleton
  if (authLoading || loading) {
    return (
      <div
        className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8"
        dir="rtl"
      >
        <div className="max-w-7xl mx-auto">
          <div className="h-8 bg-gray-200 rounded w-48 mb-8 animate-pulse"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className="bg-white rounded-xl h-80 animate-pulse border border-gray-100"
              >
                <div className="h-48 bg-gray-200 rounded-t-xl"></div>
                <div className="p-4 space-y-3">
                  <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                  <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                  <div className="flex justify-between mt-4">
                    <div className="h-8 w-8 bg-gray-200 rounded-full"></div>
                    <div className="h-4 w-16 bg-gray-200 rounded"></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8 font-sans"
      dir="rtl"
    >
      <SEO
        title="الخدمات المفضلة | منصة إنالة"
        description="قائمة الخدمات المفضلة المحفوظة في حسابك عبر منصة إنالة."
        noIndex={true}
      />
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-3 mb-8">
          <FavoriteBorder className="text-red-500 text-3xl" />
          <h1 className="text-3xl font-bold text-gray-900">الخدمات المفضلة</h1>
          <span className="bg-red-100 text-red-600 px-3 py-1 rounded-full text-sm font-bold">
            {favorites.length}
          </span>
        </div>

        {/* Content */}
        {favorites.length > 0 ? (
          <div
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {favorites.map((service) => (
              <FavoriteCard
                key={service.id}
                service={service}
                ownerData={ownersMap[service.userId] || null}
                onRemove={() => handleRemove(service.id)}
              />
            ))}
          </div>
        ) : (
          /* Empty State */
          <div
            className="flex flex-col items-center justify-center py-20 text-center animate-fade-up"
          >
            <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mb-6 text-gray-400">
              <SearchOff style={{ fontSize: 48 }} />
            </div>
            <h2 className="text-2xl font-bold text-gray-800 mb-2">
              لا توجد خدمات في المفضلة
            </h2>
            <p className="text-gray-500 mb-8 max-w-md">
              لم تقم بإضافة أي خدمات إلى المفضلة بعد. تصفح الخدمات وأضف ما يعجبك
              للرجوع إليه لاحقاً.
            </p>
            <Link
              to="/categories"
              className="bg-main hover:bg-main-muted text-white font-bold py-3 px-8 rounded-xl shadow-lg shadow-main/20 hover:shadow-xl transition-all"
            >
              تصفح الخدمات
            </Link>
          </div>
        )}
      </div>

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-6 py-3 rounded-xl shadow-2xl flex items-center gap-3 min-w-[300px] justify-between animate-fade-up ${
            toast.type === "error"
              ? "bg-red-500 text-white"
              : "bg-gray-900 text-white"
          }`}
        >
          <div className="flex items-center gap-2">
            {toast.type === "error" ? (
              <Warning className="text-white" />
            ) : (
              <CheckCircle className="text-green-400" />
            )}
            <span className="font-bold text-sm">{toast.message}</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default FavoritesPage;
