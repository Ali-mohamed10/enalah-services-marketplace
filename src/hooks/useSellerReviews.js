import { useState, useEffect } from "react";
import { subscribeToSellerReviews } from "../services/firebaseService";

/**
 * Hook to fetch and listen to seller reviews
 * @param {string} sellerId - Seller ID
 * @returns {Array} - Array of reviews
 */
export const useSellerReviews = (sellerId) => {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!sellerId) {
      setReviews([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const unsubscribe = subscribeToSellerReviews(sellerId, (reviewsList) => {
      setReviews(reviewsList);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [sellerId]);

  return { reviews, loading };
};
