import { useState, useEffect } from "react";
import { Star, StarBorder } from "@mui/icons-material";
import { useSellerReviews } from "../../hooks/useSellerReviews";
import { getUserPublicData } from "../../services/firebaseService";
import { formatDate } from "../../utils/dateUtils";
// Replace Loader with a RatingsSkeleton for consistent fast UX
const RatingsSkeleton = () => (
  <div className="space-y-4">
    {[...Array(3)].map((_, i) => (
      <div key={i} className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex gap-4 animate-pulse">
        <div className="w-12 h-12 rounded-full bg-gray-200 shrink-0"></div>
        <div className="grow space-y-2">
          <div className="flex justify-between">
            <div className="h-4 w-1/4 bg-gray-200 rounded"></div>
            <div className="h-3 w-1/6 bg-gray-200 rounded"></div>
          </div>
          <div className="h-4 w-1/3 bg-gray-200 rounded"></div>
          <div className="h-3 w-full bg-gray-200 rounded"></div>
        </div>
      </div>
    ))}
  </div>
);

const RatingsList = ({ sellerId }) => {
  const { reviews, loading: reviewsLoading } = useSellerReviews(sellerId);
  const [reviewsWithBuyers, setReviewsWithBuyers] = useState([]);
  const [isFetchingBuyers, setIsFetchingBuyers] = useState(true);

  useEffect(() => {
    if (reviewsLoading) {
      setIsFetchingBuyers(true);
      return;
    }

    if (!reviews || reviews.length === 0) {
      setReviewsWithBuyers([]);
      setIsFetchingBuyers(false);
      return;
    }

    const fetchBuyerNames = async () => {
      setIsFetchingBuyers(true);
      try {
        const uniqueBuyerIds = [...new Set(reviews.map((r) => r.buyerId))];
        const buyerDataPromises = uniqueBuyerIds.map(async (id) => {
          try {
            const data = await getUserPublicData(id);
            return { id, data };
          } catch (error) {
            console.error("Error fetching buyer data:", error);
            return { id, data: null };
          }
        });

        const buyerResults = await Promise.all(buyerDataPromises);
        const buyerCache = {};
        buyerResults.forEach((b) => {
          buyerCache[b.id] = b.data;
        });

        const reviewsWithData = reviews.map((review) => {
          const buyerData = buyerCache[review.buyerId];
          return {
            ...review,
            buyerName: buyerData?.fullName || "مستخدم",
            buyerProfileImage: buyerData?.profileImageBase64,
          };
        });

        setReviewsWithBuyers(reviewsWithData);
      } catch (error) {
        console.error("Error fetching buyer names:", error);
        setReviewsWithBuyers(reviews);
      } finally {
        setIsFetchingBuyers(false);
      }
    };

    fetchBuyerNames();
  }, [reviews, reviewsLoading]);

  const isLoading = reviewsLoading || isFetchingBuyers;

  if (isLoading) return <RatingsSkeleton />;

  if (!reviewsWithBuyers || reviewsWithBuyers.length === 0) {
    return (
      <div className="bg-white p-8 rounded-xl shadow-sm border border-gray-100 text-center animate-fadeIn">
        <Star className="text-gray-300 text-6xl mx-auto mb-4" />
        <p className="text-gray-500 text-lg">لا توجد تقييمات حالياً.</p>
        <p className="text-gray-400 text-sm mt-2">كن أول من يقيّم هذا البائع</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {reviewsWithBuyers.map((review, index) => (
        <div
          key={review.id || index}
          className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex gap-4 animate-fadeIn"
        >
          <div className="shrink-0">
            {review.buyerProfileImage ? (
              <img
                src={review.buyerProfileImage}
                alt={review.buyerName || "مستخدم"}
                loading="lazy"
                className="w-12 h-12 rounded-full object-cover border-2 border-gray-200"
              />
            ) : (
              <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold text-lg">
                {review.buyerName
                  ? review.buyerName.charAt(0).toUpperCase()
                  : "?"}
              </div>
            )}
          </div>
          <div className="grow">
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-semibold text-gray-800">
                {review.buyerName || "مستخدم"}
              </h4>
              <span className="text-xs text-gray-400">
                {formatDate(review.createdAt, {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                }, "تاريخ غير متاح")}
              </span>
            </div>
            <div className="flex items-center text-yellow-400 mb-2">
              {[...Array(5)].map((_, i) => (
                <span key={i}>
                  {i < review.rating ? (
                    <Star fontSize="small" className="fill-current" />
                  ) : (
                    <StarBorder fontSize="small" />
                  )}
                </span>
              ))}
              <span className="text-gray-600 text-sm mr-2">
                ({review.rating}/5)
              </span>
            </div>
            {review.comment && (
              <p className="text-gray-600 text-sm mt-2 leading-relaxed">
                {review.comment}
              </p>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};

export default RatingsList;
