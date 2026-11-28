import { Link } from "react-router-dom";
import { Person, Star, StarBorder } from "@mui/icons-material";
import ContactSellerButton from "../Common/ContactSellerButton";
import { useSellerReviews } from "../../hooks/useSellerReviews";
import { useMemo } from "react";
import { isAdmin } from "../../utils/adminUtils";
import adminBadge from "../../assets/imgs/admin-logo.webp";

const OwnerCard = ({ owner }) => {

  // Get seller reviews if owner is a seller
  const ownerId = owner?.uid || owner?.id;

  // Get seller reviews if owner is a seller
  const { reviews } = useSellerReviews(ownerId);

  // Calculate rating stats from reviews or use sellerStats
  const ratingStats = useMemo(() => {
    if (owner?.sellerStats) {
      return {
        averageRating: owner.sellerStats.averageRating || 0,
        totalReviews: owner.sellerStats.totalReviews || 0,
      };
    }

    // Calculate from reviews if sellerStats not available
    if (reviews && reviews.length > 0) {
      const sumRatings = reviews.reduce(
        (sum, review) => sum + (review.rating || 0),
        0,
      );
      const averageRating = sumRatings / reviews.length;
      return {
        averageRating: Math.round(averageRating * 10) / 10, // Round to 1 decimal
        totalReviews: reviews.length,
      };
    }

    return {
      averageRating: 0,
      totalReviews: 0,
    };
  }, [owner?.sellerStats, reviews]);


  if (!owner) return null;

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 mb-6">
      <h3 className="text-lg font-bold text-gray-800 mb-4 border-b pb-2">
        عن البائع
      </h3>

      <div className="flex items-center gap-4">
        <Link to={`/user/${owner.username}`} className="shrink-0">
          {(owner.profileImageUrl || owner.profileImage || owner.profileImageBase64) ? (
            <img
              src={owner.profileImageUrl || owner.profileImage || owner.profileImageBase64}
              alt={owner.fullName || owner.name || owner.username || "صورة مقدم الخدمة"}
              loading="lazy"
              decoding="async"
              width={64}
              height={64}
              className="w-16 h-16 rounded-full object-cover border-2 border-gray-100 hover:border-blue-500 transition-colors"
            />
          ) : (
            <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center text-gray-400">
              <Person fontSize="large" />
            </div>
          )}
        </Link>

        <div className="flex-1 min-w-0">
          <Link
            to={`/user/${owner.username}`}
            className="font-bold text-gray-900 hover:text-blue-600 transition-colors flex items-center gap-1"
          >
            {owner.fullName || owner.name || owner.username}
            {isAdmin(owner) && (
              <img
                src={adminBadge}
                alt=""
                aria-hidden="true"
                className="w-4 h-4 object-contain"
                title="مسؤول النظام"
                loading="lazy"
                width={16}
                height={16}
              />
            )}
          </Link>
          <p className="text-sm text-gray-500 break-words mb-1">
            {owner.jobTitle || "بائع جديد"}
          </p>

          {/* Rating Display */}
          {ratingStats.totalReviews > 0 ? (
            <div className="flex items-center gap-2 text-sm">
              <div className="flex items-center gap-0.5 text-yellow-500">
                {[...Array(5)].map((_, i) => (
                  <span key={i}>
                    {i < Math.round(ratingStats.averageRating) ? (
                      <Star fontSize="small" className="fill-current" />
                    ) : (
                      <StarBorder fontSize="small" />
                    )}
                  </span>
                ))}
              </div>
              <span className="font-bold text-gray-700">
                {ratingStats.averageRating.toFixed(1)}
              </span>
              <span className="text-gray-400">
                ({ratingStats.totalReviews}{" "}
                {ratingStats.totalReviews === 1 ? "تقييم" : "تقييمات"})
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-1 text-gray-400 text-sm">
              <StarBorder fontSize="small" />
              <span>لا توجد تقييمات بعد</span>
            </div>
          )}
        </div>
      </div>

      <ContactSellerButton
        sellerId={ownerId}
        className="mt-4 block w-full py-2 text-center text-sm font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
      >
        تواصل مع البائع
      </ContactSellerButton>
    </div>
  );
};

export default OwnerCard;
