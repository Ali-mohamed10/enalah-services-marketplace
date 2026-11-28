import { Link } from "react-router-dom";
import { useMemo, memo, useState, useEffect } from "react";
import { cachedGetUserPublicData } from "../../utils/userCache";
import { useAuth } from "../../context/AuthContext";
import { isAdmin } from "../../utils/adminUtils";
import { calculateOrderPricing } from "../../services/platformSettingsService";

// ── Inline SVG Icons (zero external dependency) ──

const StarFilledIcon = memo(({ className = "w-4 h-4" }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="currentColor"
    className={className}
  >
    <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
  </svg>
));
StarFilledIcon.displayName = "StarFilledIcon";

const StarEmptyIcon = memo(({ className = "w-4 h-4" }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    className={className}
  >
    <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
  </svg>
));
StarEmptyIcon.displayName = "StarEmptyIcon";

const AccountCircleIcon = memo(({ className = "w-7 h-7 text-gray-300" }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="currentColor"
    className={className}
  >
    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 4c1.93 0 3.5 1.57 3.5 3.5S13.93 13 12 13s-3.5-1.57-3.5-3.5S10.07 6 12 6zm0 14c-2.03 0-4.43-.82-6.14-2.88C7.55 15.8 9.68 15 12 15s4.45.8 6.14 2.12C16.43 19.18 14.03 20 12 20z" />
  </svg>
));
AccountCircleIcon.displayName = "AccountCircleIcon";

const SARIcon = memo(({ className }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 1124.14 1256.39"
    className={className}
  >
    <path
      d="M699.62,1113.02h0c-20.06,44.48-33.32,92.75-38.4,143.37l424.51-90.24c20.06-44.47,33.31-92.75,38.4-143.37l-424.51,90.24Z"
      fill="currentColor"
    />
    <path
      d="M1085.73,895.8c20.06-44.47,33.32-92.75,38.4-143.37l-330.68,70.33v-135.2l292.27-62.11c20.06-44.47,33.32-92.75,38.4-143.37l-330.68,70.27V66.13c-50.67,28.45-95.67,66.32-132.25,110.99v403.35l-132.25,28.11V0c-50.67,28.44-95.67,66.32-132.25,110.99v525.69l-295.91,62.88c-20.06,44.47-33.33,92.75-38.42,143.37l334.33-71.05v170.26l-358.3,76.14c-20.06,44.47-33.32,92.75-38.4,143.37l375.04-79.7c30.53-6.35,56.77-24.4,73.83-49.24l68.78-101.97v-.02c7.14-10.55,11.3-23.27,11.3-36.97v-149.98l132.25-28.11v270.4l424.53-90.28Z"
      fill="currentColor"
    />
  </svg>
));
SARIcon.displayName = "SARIcon";

// ── Pre-built star arrays to avoid re-creating on each render ──
const STAR_INDICES = [0, 1, 2, 3, 4];

/** Compact star rating row — memoized to avoid re-renders */
const StarRating = memo(({ averageRating, totalReviews }) => {
  if (totalReviews <= 0) return null;

  const filledCount = Math.round(averageRating);

  return (
    <div className="flex items-center flex-wrap gap-2 mb-2">
      <div className="flex items-center gap-0.5 text-yellow-500">
        {STAR_INDICES.map((i) =>
          i < filledCount ? (
            <StarFilledIcon key={i} className="w-3.5 h-3.5 fill-current" />
          ) : (
            <StarEmptyIcon key={i} className="w-3.5 h-3.5 text-yellow-500" />
          ),
        )}
      </div>
      <span className="text-sm font-bold text-gray-700">
        {averageRating.toFixed(1)}
      </span>
      <span className="text-xs text-gray-400">({totalReviews})</span>
    </div>
  );
});
StarRating.displayName = "StarRating";

/**
 * ServiceCard — Performance-optimized
 *
 * Accepts optional `ownerData` prop from parent to avoid N+1 queries.
 * If ownerData is NOT provided, falls back to individual fetch (backward compat).
 */
const ServiceCard = memo(
  ({
    service,
    ownerData: ownerDataProp = null,
    priority = false,
    showFavoriteActions = false,
    children,
  }) => {
    const { user, userData } = useAuth();
    const [ownerDataLocal, setOwnerDataLocal] = useState(null);

    // Use prop if available, otherwise use locally-fetched data
    const ownerData = ownerDataProp || ownerDataLocal;

    const isOwner = user?.uid === service?.userId;
    const userIsAdmin = isAdmin(userData);
    const canViewStats = isOwner || userIsAdmin;
    const isTextPrice = isNaN(Number(service?.price));
    const pricing = useMemo(
      () => calculateOrderPricing(service?.price, 0),
      [service?.price],
    );
    const displayPrice = isTextPrice
      ? service?.price || "التواصل أولاً"
      : isOwner
        ? pricing.originalPrice
        : pricing.buyerBasePrice;

    // Cover image: prefer Storage URL, fallback to Base64
    const coverImage = service?.coverImageUrl || service?.coverImageBase64;

    // Only fetch owner data individually if NOT provided via prop (backward compat)
    useEffect(() => {
      if (ownerDataProp !== undefined && ownerDataProp !== null) return;
      if (ownerDataProp === null) return; // Parent is managing owner data batch

      let isMounted = true;
      const fetchOwnerData = async () => {
        if (service?.userId) {
          try {
            const owner = await cachedGetUserPublicData(service.userId);
            if (isMounted) setOwnerDataLocal(owner);
          } catch (error) {
            console.error("Error fetching owner data:", error);
          }
        }
      };

      fetchOwnerData();
      return () => {
        isMounted = false;
      };
    }, [service?.userId, ownerDataProp]);

    // Calculate rating stats from owner sellerStats or service
    const ratingStats = useMemo(() => {
      if (ownerData?.sellerStats && ownerData.sellerStats.totalReviews > 0) {
        return {
          averageRating: Number(ownerData.sellerStats.averageRating) || 5,
          totalReviews: Number(ownerData.sellerStats.totalReviews) || 0,
        };
      }
      if (service?.rating || service?.averageRating) {
        return {
          averageRating: Number(service.rating || service.averageRating) || 0,
          totalReviews:
            Number(service.reviewsCount || service.totalReviews) || 0,
        };
      }

      return {
        averageRating: 0,
        totalReviews: 0,
      };
    }, [
      ownerData?.sellerStats,
      service?.rating,
      service?.averageRating,
      service?.reviewsCount,
      service?.totalReviews,
    ]);

    // Owner profile image: prefer Storage URL, fallback to Base64
    const ownerProfileImage =
      ownerData?.profileImageUrl || ownerData?.profileImageBase64;

    const primaryCategory =
      service.mainCategory ||
      service.category ||
      (Array.isArray(service.categories) && service.categories[0]) ||
      "";

    const allCategories =
      Array.isArray(service.categories) && service.categories.length > 0
        ? service.categories
        : primaryCategory
        ? [primaryCategory]
        : [];

    const extraCount = allCategories.length > 1 ? allCategories.length - 1 : 0;

    return (
      <div className="bg-white rounded-xl shadow-md hover:shadow-md border border-gray-300 flex flex-col h-full relative overflow-hidden transition-shadow duration-150">
        {/* Image */}
        <Link
          to={`/service/${service.id}`}
          aria-label={`عرض تفاصيل: ${service.title}`}
        >
          <div className="h-48 bg-gray-100 relative overflow-hidden">
            {coverImage ? (
              <img
                loading={priority ? "eager" : "lazy"}
                fetchPriority={priority ? "high" : "auto"}
                decoding="async"
                src={coverImage}
                alt={service.title || "خدمة على إنالة"}
                className="w-full h-full object-contain transition-transform duration-200 hover:scale-105"
                width={400}
                height={192}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = "/og-image.jpg";
                }}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gray-100 text-gray-300">
                <span className="text-4xl">🖼️</span>
              </div>
            )}

            {/* Category Badge — Sleek High-Performance Pill */}
            {primaryCategory && (
              <div
                className="absolute top-2.5 right-2.5 z-10 max-w-[80%] inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/95 border border-white/80 shadow-2xs text-[#0e3359] text-[11px] font-bold tracking-tight transition-transform duration-150 hover:scale-105"
                title={allCategories.join(" • ")}
              >
                <span className="truncate max-w-[130px]">{primaryCategory}</span>
                {extraCount > 0 && (
                  <span className="text-[10px] font-extrabold px-1.5 py-0.2 rounded-full bg-[#0e3359]/10 text-[#0e3359] shrink-0">
                    +{extraCount}
                  </span>
                )}
              </div>
            )}

            {/* Status Badge for pending/rejected services */}
            {service.status === "pending_verification" && (
              <div className="absolute bottom-2 left-2 bg-amber-500 text-white text-xs font-bold px-2 py-1 rounded-full shadow-sm">
                ⏳ قيد المراجعة
              </div>
            )}
            {service.status === "rejected" && (
              <div className="absolute bottom-2 left-2 bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-full shadow-sm">
                ❌ مرفوضة
              </div>
            )}
          </div>

          {/* Content */}
          <div className="p-4 flex flex-col grow">
            {/* Owner Info */}
            {ownerData && (
              <div className="flex items-center gap-2 mb-3">
                <div className="w-7 h-7 rounded-full overflow-hidden border border-gray-100 bg-gray-50 shrink-0">
                  {ownerProfileImage ? (
                    <img
                      src={ownerProfileImage}
                      alt={ownerData.fullName || ownerData.username || "مقدم الخدمة"}
                      className="w-full h-full object-cover"
                      loading="lazy"
                      decoding="async"
                      width={28}
                      height={28}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-300">
                      <AccountCircleIcon className="w-6 h-6" />
                    </div>
                  )}
                </div>
                <span className="text-xs font-medium text-gray-600 truncate">
                  {ownerData.fullName || ownerData.username}
                </span>
              </div>
            )}

            <h3 className="font-semibold text-gray-800 mb-2 line-clamp-1">
              {service.title}
            </h3>

            {/* Footer */}
            <div className="pt-2 border-t border-gray-50 mt-auto">
              {/* Rating Display — Extracted memoized component */}
              <StarRating
                averageRating={ratingStats.averageRating}
                totalReviews={ratingStats.totalReviews}
              />

              {/* Delivery Time & Price */}
              <div className="flex flex-wrap gap-2 items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  {service.deliveryTime && (
                    <span className="text-xs text-gray-500 flex items-center gap-1">
                      <span>⏱️</span>
                      {service.deliveryTime}
                    </span>
                  )}
                  {canViewStats && (
                    <span
                      className="text-[11px] font-bold text-main bg-blue-50/80 border border-blue-100/70 px-2 py-0.5 rounded-md flex items-center gap-1 shadow-2xs"
                      title="عدد المشاهدات (مرئي لك كصاحب الخدمة أو كمسؤول فقط)"
                    >
                      <span>👁️</span>
                      <span>{Number(service.viewsCount ?? service.views_count ?? 0).toLocaleString("ar-EG")}</span>
                    </span>
                  )}
                </div>
                {isTextPrice ? (
                  displayPrice === "تطوع" ? (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-600 border border-blue-200">
                      🤝 (تطوع) مجانية
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-600 border border-amber-200">
                      💬 التواصل أولاً
                    </span>
                  )
                ) : (
                  <span className="font-extrabold text-[#0e3359] text-base tracking-tight">
                    {typeof displayPrice === "number"
                      ? Number(displayPrice.toFixed(2))
                      : displayPrice}{" "}
                    <SARIcon className="w-4 h-4 inline-block align-middle fill-current opacity-80" />
                  </span>
                )}
              </div>

              {/* Actions */}
              {showFavoriteActions && children && (
                <div className="mt-2">{children}</div>
              )}
            </div>
          </div>
        </Link>
      </div>
    );
  },
);

ServiceCard.displayName = "ServiceCard";
export default ServiceCard;
