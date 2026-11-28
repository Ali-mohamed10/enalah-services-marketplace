/**
 * serviceRotation.js — Fair Service Rotation & Sorting Utilities
 * 
 * Provides deterministic time-bucket periodic shuffling for marketplace services.
 * Ensures equal exposure for all sellers without randomness jitter or pagination breakage.
 */

import { parseDate } from "./dateUtils.js";

// Default interval: 6 hours (4 distinct balanced exposure cycles per day)
export const DEFAULT_ROTATION_INTERVAL_HOURS = 6;

/**
 * Calculates current time-bucket index based on the rotation interval.
 * @param {number} intervalHours - Interval in hours
 * @returns {number} Integer bucket index
 */
export const getRotationBucket = (intervalHours = DEFAULT_ROTATION_INTERVAL_HOURS) => {
  const msInBucket = intervalHours * 60 * 60 * 1000;
  return Math.floor(Date.now() / msInBucket);
};

/**
 * Lightweight 32-bit FNV-1a hash algorithm for fast, uniform, deterministic distribution.
 * Converts string to a float between 0 and 1.
 * @param {string} str - Input key
 * @returns {number} Float in range [0, 1)
 */
export const deterministicHash = (str) => {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  // Convert 32-bit signed integer to unsigned [0, 1)
  return (hash >>> 0) / 4294967296;
};

/**
 * Computes deterministic fair score for a service in the given time bucket.
 * @param {Object} service - Service document
 * @param {number} bucket - Current time bucket index
 * @returns {number} Score
 */
export const getServiceRotationScore = (service, bucket) => {
  const serviceId = service.id || service._id || "";
  const key = `${serviceId}_bucket_${bucket}`;
  return deterministicHash(key);
};

/**
 * Sorts an array of service objects based on the requested criteria.
 * @param {Array} services - Array of service items
 * @param {string} sortBy - Sort criteria ('fair-rotation' | 'newest' | 'rating' | 'price-asc' | 'price-desc')
 * @param {number} intervalHours - Rotation interval in hours
 * @param {Object} ownersMap - Map of userId -> userData with sellerStats
 * @param {number} pageSize - Number of items per rotation batch/page (default: 12)
 * @returns {Array} Sorted new array
 */
export const sortServices = (
  services,
  sortBy = "fair-rotation",
  intervalHours = DEFAULT_ROTATION_INTERVAL_HOURS,
  ownersMap = {},
  pageSize = 12
) => {
  if (!Array.isArray(services) || services.length <= 1) {
    return services || [];
  }

  const list = [...services];

  switch (sortBy) {
    case "fair-rotation": {
      const total = list.length;
      if (total <= pageSize) {
        return list;
      }

      // 1. Establish a stable, deterministic, well-mixed base sequence across all services (by hash)
      const baseSorted = [...list].sort((a, b) => {
        const idA = a.id || a._id || "";
        const idB = b.id || b._id || "";
        const hashA = deterministicHash(idA);
        const hashB = deterministicHash(idB);
        return hashB - hashA;
      });

      // 2. Compute exact cyclic block shift offset for the current time bucket
      // Guarantees that every new rotation cycle advances by exactly `pageSize` items (12 items),
      // completely replacing the previous top 12 with a brand new set of 12 distinct items.
      const bucket = getRotationBucket(intervalHours);
      const shiftOffset = (bucket * pageSize) % total;

      // 3. Cyclic array rotation
      return [
        ...baseSorted.slice(shiftOffset),
        ...baseSorted.slice(0, shiftOffset),
      ];
    }

    case "newest": {
      return list.sort((a, b) => {
        const timeA = parseDate(a.createdAt)?.getTime() || 0;
        const timeB = parseDate(b.createdAt)?.getTime() || 0;
        return timeB - timeA;
      });
    }

    case "rating": {
      return list.sort((a, b) => {
        const ownerA = ownersMap?.[a.userId || a.ownerId];
        const ownerB = ownersMap?.[b.userId || b.ownerId];

        // 1. Average Rating: check service first, then owner's sellerStats / rating
        const ratingA = Number(
          a.rating || a.averageRating || ownerA?.sellerStats?.averageRating || ownerA?.rating || 0
        );
        const ratingB = Number(
          b.rating || b.averageRating || ownerB?.sellerStats?.averageRating || ownerB?.rating || 0
        );

        // 2. Reviews Count: check service first, then owner's sellerStats / totalReviews
        const reviewsA = Number(
          a.reviewsCount || a.totalReviews || ownerA?.sellerStats?.totalReviews || (ownerA?.sellerStats?.totalRatings) || (ratingA > 0 ? 1 : 0)
        );
        const reviewsB = Number(
          b.reviewsCount || b.totalReviews || ownerB?.sellerStats?.totalReviews || (ownerB?.sellerStats?.totalRatings) || (ratingB > 0 ? 1 : 0)
        );

        // Primary: Highest Rating first (5.0 > 4.0 > 0)
        if (ratingB !== ratingA) {
          return ratingB - ratingA;
        }

        // Secondary: Most Reviews first (3 reviews > 1 review)
        if (reviewsB !== reviewsA) {
          return reviewsB - reviewsA;
        }

        // Tertiary: Newest first as tie-breaker
        const timeA = parseDate(a.createdAt)?.getTime() || 0;
        const timeB = parseDate(b.createdAt)?.getTime() || 0;
        return timeB - timeA;
      });
    }

    case "price-asc": {
      return list.sort((a, b) => {
        const priceA = Number(a.price) || 0;
        const priceB = Number(b.price) || 0;
        return priceA - priceB;
      });
    }

    case "price-desc": {
      return list.sort((a, b) => {
        const priceA = Number(a.price) || 0;
        const priceB = Number(b.price) || 0;
        return priceB - priceA;
      });
    }

    default:
      return list;
  }
};

/**
 * Sort options definition for UI dropdowns/pills
 */
export const SORT_OPTIONS = [
  { id: "fair-rotation", label: "الكل", icon: "", badge: "" },
  { id: "newest", label: "الأحدث", icon: "🕒" },
  { id: "rating", label: "الأعلى تقييماً", icon: "⭐" },
  { id: "price-asc", label: "الأقل سعراً", icon: "💵" },
  { id: "price-desc", label: "الأعلى سعراً", icon: "💎" },
];
